/* Encrypted, acknowledged Yjs transport. WebSocket OPEN is never a freshness
 * guarantee. A replay boundary + committed upload acknowledgements + a barrier
 * establish what the server has received. Local IndexedDB state is re-uploaded
 * on every connection, so recovery never needs another member to be online.
 */
import * as Y from 'yjs';
import { browser } from '$app/environment';
import { decryptPayload, deriveKey, deriveRoomAccess, encryptPayload, InsecureContextError, type RoomAccess } from './crypto';
import { frame, parse, MSG_STEP1, MSG_UPDATE } from './protocol';
import { REMOTE_ORIGIN, LOCAL_LOAD, type RoomPersistence } from './persistence';
import { type SyncStatus, type SyncProblem } from './status';
import { PROOF_PREFIX, ROOM_FULL_MESSAGE, SIZE_ERROR_MESSAGE } from './room-access.js';
import { MAX_MESSAGE_BYTES, PACKET_MAGIC, PROTOCOL_VERSION, payloadHash } from './relay-protocol.js';

export type ConnectionStatus = SyncStatus['phase'];
const TIMEOUT_MS = 12_000;
/** A socket that hasn't opened by now is shown as offline, but kept: a sleeping group can take longer to wake. */
const OFFLINE_AFTER_MS = 6_000;
/** Only a socket still unopened by now is abandoned for a fresh attempt. */
const OPEN_GIVE_UP_MS = 30_000;
/** A full room stays full until someone compacts it, and every attempt replays the whole history, so wait. */
const ROOM_FULL_RETRY_MS = 5 * 60_000;
/** History worth replacing with a single snapshot once this phone is up to date. */
const COMPACT_MIN_ENTRIES = 50;
const COMPACT_MIN_BYTES = 256 * 1024;

export class EncryptedSyncProvider {
	private ws: WebSocket | null = null;
	private destroyed = false;
	private key: Promise<CryptoKey>;
	private listeners = new Set<(status: SyncStatus) => void>();
	private state: SyncStatus = { phase: 'loading', checking: true, problem: null, lastSyncedAt: null, unverifiedSince: Date.now(), pendingChanges: 0 };
	private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
	private deadline: ReturnType<typeof setTimeout> | null = null;
	private openTimer: ReturnType<typeof setTimeout> | null = null;
	/** when the current socket was created, until it opens or closes */
	private connectingSince: number | null = null;
	private heartbeat: ReturnType<typeof setInterval> | null = null;
	private pullTimer: ReturnType<typeof setTimeout> | null = null;
	private reconnectDelay = 1000;
	/** Until then only the Try again button reconnects a full group: every attempt replays up to MAX_ROOM_BYTES. */
	private holdUntil = 0;
	private sendQueue: Promise<void> = Promise.resolve();
	private receiveQueue: Promise<void> = Promise.resolve();
	private pending = new Set<string>();
	private sending = 0;
	private supported = false;
	private replayed = false;
	private durable = false;
	private complete = true;
	private sessionProblem: SyncProblem | null = null;
	/** The server refused this key; nothing reconnects after that. */
	private denied = false;
	private recoveries = 0;
	private replay: Uint8Array[] = [];
	private replayBytes = 0;
	private replayCount = 0;
	private compacted = false;
	/** This phone held data of its own before connecting, so it can vouch for a trimmed server history. */
	private seeded = false;
	private fresh = false;
	private revision = 0;
	private access: RoomAccess | null = null;
	private barrier: { id: string; version: number } | null = null;
	private unsubscribeLocal: (() => void) | undefined;

	constructor(private doc: Y.Doc, private url: string, secret: string, private persistence?: RoomPersistence) {
		this.key = deriveKey(secret);
		const accessPromise = deriveRoomAccess(secret);
		doc.on('update', this.onUpdate);
		this.unsubscribeLocal = persistence?.onChange((local) => {
			this.setState({ pendingChanges: local.pendingChanges, lastSyncedAt: local.lastSyncedAt });
		});
		if (typeof window !== 'undefined') {
			window.addEventListener('online', this.reconnectUnlessHeld);
			window.addEventListener('offline', this.reconnectUnlessHeld);
			document.addEventListener('visibilitychange', this.handleVisibility);
			window.addEventListener('pageshow', this.handlePageShow);
		}
		this.start(accessPromise).catch((error) => this.fail(this.startupProblem(error), false));
	}

	private async start(accessPromise: Promise<RoomAccess>): Promise<void> {
		// waiting on all three together keeps a failure in one from leaving another unhandled
		[, , this.access] = await Promise.all([this.persistence?.ready, this.key, accessPromise]);
		const hasData = this.doc.store.clients.size > 0;
		this.seeded = hasData && !this.persistence?.state.partial;
		this.fresh = !hasData;
		this.setState({ lastSyncedAt: this.persistence?.state.lastSyncedAt ?? null, unverifiedSince: this.persistence?.state.unverifiedSince ?? Date.now() });
		this.connect();
	}

	private startupProblem(error: unknown): SyncProblem {
		if (error instanceof InsecureContextError) return 'insecure';
		return this.persistence?.state.phase === 'error' ? 'storage' : 'decrypt';
	}

	get status(): ConnectionStatus { return this.state.phase; }
	get snapshot(): SyncStatus { return this.state; }
	onStatusChange(listener: (status: SyncStatus) => void): () => void {
		this.listeners.add(listener);
		listener(this.state);
		return () => this.listeners.delete(listener);
	}

	private setState(patch: Partial<SyncStatus>): void {
		if (patch.phase && patch.phase !== 'synced') this.persistence?.invalidate();
		this.state = { ...this.state, ...patch };
		for (const listener of this.listeners) listener(this.state);
	}

	private isCurrent(ws: WebSocket): boolean { return !this.destroyed && this.ws === ws; }

	private connect(): void {
		const access = this.access;
		// no access means startup failed or hasn't finished; neither can be retried from here
		if (this.destroyed || this.denied || !access) return;
		if (typeof navigator !== 'undefined' && navigator.onLine === false) {
			this.showOffline();
			return;
		}
		this.holdUntil = 0;
		this.supported = this.replayed = this.durable = false;
		this.complete = true;
		this.sessionProblem = null;
		this.pending.clear();
		this.sending = 0;
		this.barrier = null;
		this.replay = [];
		this.replayBytes = 0;
		this.sendQueue = this.receiveQueue = Promise.resolve();
		// While the server is out of reach, retries stay quiet: the phone keeps saying "Offline".
		if (this.state.phase === 'offline') this.setState({ problem: null });
		else this.setState({ phase: 'connecting', checking: true, problem: null, unverifiedSince: this.state.unverifiedSince ?? Date.now() });
		let ws: WebSocket;
		try { ws = new WebSocket(`${this.url}/${access.relayRoomId}`, [`${PROOF_PREFIX}${access.proof}`]); }
		catch { this.unreachable(); return; }
		this.ws = ws;
		this.connectingSince = Date.now();
		ws.binaryType = 'arraybuffer';
		let opened = false;
		this.openTimer = setTimeout(() => {
			if (!this.isCurrent(ws) || opened) return;
			this.showOffline();
			this.openTimer = setTimeout(() => { if (this.isCurrent(ws) && !opened) this.unreachable(); }, OPEN_GIVE_UP_MS - OFFLINE_AFTER_MS);
		}, OFFLINE_AFTER_MS);
		ws.onopen = () => {
			if (!this.isCurrent(ws)) return;
			opened = true;
			this.connectingSince = null;
			if (this.openTimer) clearTimeout(this.openTimer);
			this.openTimer = null;
			this.setState({ phase: 'syncing', checking: true, problem: null });
			this.armDeadline(ws);
			this.heartbeat = setInterval(() => {
				if (!this.isCurrent(ws) || document.visibilityState === 'hidden') return;
				this.requestBarrier();
			}, 20_000);
		};
		ws.onmessage = (event) => {
			// A long history is slow, not broken: only silence counts as a timeout.
			if (this.state.phase !== 'synced') { this.clearDeadline(); this.armDeadline(ws); }
			this.receiveQueue = this.receiveQueue.then(async () => {
				if (!this.isCurrent(ws)) return;
				if (typeof event.data === 'string') await this.receiveControl(ws, event.data);
				else {
					const plain = await decryptPayload(await this.key, new Uint8Array(event.data as ArrayBuffer));
					if (!this.isCurrent(ws)) return;
					const message = parse(plain);
					if (message.kind === 'step1') this.scheduleReply(message.body);
					else {
						if (!this.replayed) { this.replay.push(message.body); this.replayBytes += (event.data as ArrayBuffer).byteLength; }
						if (this.state.phase === 'synced') this.setState({ phase: 'syncing', unverifiedSince: Date.now() });
						Y.applyUpdate(this.doc, message.body, REMOTE_ORIGIN);
					}
				}
			}).catch(() => {
				if (this.isCurrent(ws)) this.fail('decrypt', false);
			});
		};
		ws.onclose = () => {
			if (!this.isCurrent(ws)) return;
			if (!opened) { this.unreachable(); return; }
			// The server dropped an open connection (a deploy, a restart): reconnect quietly. Messages
			// still being decrypted come first, since the last one may be the error that explains the close.
			void this.receiveQueue.then(() => { if (this.isCurrent(ws)) this.recover('network'); });
		};
		ws.onerror = () => { if (this.isCurrent(ws) && !opened) this.unreachable(); };
	}

	/** No answer from the server at all. From the user's side that is simply being offline:
	 *  their data stays on screen, the status says so, and the phone keeps trying on its own. */
	private unreachable(): void {
		if (this.destroyed) return;
		this.closeSocket();
		this.showOffline();
		this.scheduleReconnect();
	}

	private showOffline(): void {
		this.setState({ phase: 'offline', checking: false, problem: null, unverifiedSince: this.state.unverifiedSince ?? Date.now() });
	}

	/** A transient inconsistency (a dropped socket, a gap in revision numbers) is fixed by a
	 *  fresh replay. Only if that keeps failing is it worth showing the user. */
	private recover(problem: SyncProblem): void {
		if (this.recoveries >= 3) { this.fail(problem); return; }
		this.recoveries++;
		this.closeSocket();
		this.connect();
	}

	/** Whether this phone holds anything a peer with the given state vector lacks. */
	private hasNewFor(vector: Uint8Array): boolean {
		const theirs = Y.decodeStateVector(vector);
		for (const [client, clock] of Y.decodeStateVector(Y.encodeStateVector(this.doc))) {
			if ((theirs.get(client) ?? 0) < clock) return true;
		}
		return false;
	}

	/** Local edits or deletes the server hasn't confirmed. Deletes don't show in a state vector. */
	private unconfirmed(): boolean {
		const local = this.persistence?.state;
		return !local || local.pendingChanges > 0 || local.lastSyncedAt === null;
	}

	private async receiveControl(ws: WebSocket, data: string): Promise<void> {
		if (data === 'pong') return;
		let message: { type?: string; protocol?: number; revision?: number; durable?: boolean; complete?: boolean; hash?: string; id?: string; reason?: string };
		try { message = JSON.parse(data); } catch { return; }
		if (!message || typeof message !== 'object') return;
		if (message.type === 'ready') {
			if (message.protocol !== PROTOCOL_VERSION || !Number.isSafeInteger(message.revision)) { this.fail('protocol', false); return; }
			this.supported = this.replayed = true;
			this.durable = message.durable === true;
			this.complete = message.complete === true;
			if (!this.complete && this.fresh) this.persistence?.markPartial();
			this.revision = message.revision!;
			// Upload only what the server lacks. Re-sending the whole group on every
			// connection is what made histories balloon (encryption defeats dedupe).
			let serverVector: Uint8Array = Y.encodeStateVector(new Map());
			try { if (this.replay.length) serverVector = Y.encodeStateVectorFromUpdate(Y.mergeUpdates(this.replay)); }
			catch { /* Fall back to a full upload. */ }
			this.replayCount = this.replay.length;
			this.replay = [];
			if (this.sessionProblem) return;
			if (this.hasNewFor(serverVector) || this.unconfirmed()) this.send(MSG_UPDATE, Y.encodeStateAsUpdate(this.doc, serverVector));
			this.send(MSG_STEP1, Y.encodeStateVector(this.doc));
			return;
		}
		if (message.type === 'denied') { this.deny(); return; }
		if (message.type === 'error') { this.fail(this.serverErrorProblem(message.reason)); return; }
		if (message.type === 'ack' || message.type === 'revision') {
			if (!Number.isSafeInteger(message.revision) || message.revision! > this.revision + 1) { this.recover('history'); return; }
			this.revision = Math.max(this.revision, message.revision!);
			if (message.hash) this.pending.delete(message.hash);
			this.requestBarrier();
			return;
		}
		if (message.type === 'caught-up' && this.barrier && message.id === this.barrier.id) {
			const version = this.barrier.version;
			this.barrier = null;
			if (message.revision !== this.revision) { this.recover('history'); return; }
			if (this.sessionProblem) return;
			if (!this.durable) { this.fail('storage', false); return; }
			// Changes that refer to data lost before this version (an old server dropped some)
			// can never be completed by any device, so they must not block sync forever.
			if (!this.complete) {
				if (!this.seeded) { this.fail('history', false); return; }
				// Everything this phone holds has been uploaded and acknowledged, so the server log is whole again.
				this.complete = true;
				ws.send(JSON.stringify({ type: 'complete' }));
				this.requestBarrier();
				return;
			}
			if (this.pending.size || this.sending || version !== (this.persistence?.changeVersion ?? 0)) { this.requestBarrier(); return; }
			const at = Date.now();
			try { await this.persistence?.confirm(version, at); }
			catch { this.fail('storage', false); return; }
			if (!this.isCurrent(ws) || this.pending.size || this.sending || version !== (this.persistence?.changeVersion ?? 0)) return;
			this.clearDeadline();
			this.reconnectDelay = 1000;
			this.recoveries = 0;
			this.setState({ phase: 'synced', checking: false, problem: null, lastSyncedAt: at, unverifiedSince: null, pendingChanges: 0 });
			this.compact(ws);
		}
	}

	private serverErrorProblem(reason: string | undefined): SyncProblem {
		if (reason === SIZE_ERROR_MESSAGE.reason) return 'size';
		return reason === ROOM_FULL_MESSAGE.reason ? 'full' : 'storage';
	}

	private onUpdate = (update: Uint8Array, origin: unknown): void => {
		if (origin === REMOTE_ORIGIN || origin === LOCAL_LOAD) return;
		if (!this.sessionProblem) this.setState({ phase: navigator.onLine === false ? 'offline' : this.ws?.readyState === WebSocket.OPEN ? 'syncing' : this.state.phase, unverifiedSince: this.state.unverifiedSince ?? Date.now() });
		this.send(MSG_UPDATE, update);
	};

	private send(type: number, body: Uint8Array): void {
		const ws = this.ws;
		if (!ws || ws.readyState !== WebSocket.OPEN || !this.supported || this.sessionProblem) return;
		this.sending++;
		this.sendQueue = this.sendQueue.then(async () => {
			if (!this.isCurrent(ws)) return;
			await this.persistence?.flush();
			const encrypted = await encryptPayload(await this.key, frame(type, body));
			if (!this.isCurrent(ws) || ws.readyState !== WebSocket.OPEN) return;
			if (encrypted.length + 5 > MAX_MESSAGE_BYTES) { this.fail('size', false); return; }
			const durable = type === MSG_UPDATE;
			const packet = new Uint8Array(5 + encrypted.length);
			packet.set(PACKET_MAGIC);
			packet[4] = durable ? 1 : 0;
			packet.set(encrypted, 5);
			if (durable) {
				const hash = await payloadHash(encrypted);
				if (!this.isCurrent(ws)) return;
				this.pending.add(hash);
			}
			ws.send(packet);
		}).catch(() => { if (this.isCurrent(ws)) this.fail('storage'); }).finally(() => {
			if (!this.isCurrent(ws)) return;
			this.sending--;
			this.requestBarrier();
		});
		this.armDeadline(ws);
	}

	private requestBarrier(): void {
		const ws = this.ws;
		if (!ws || !this.supported || !this.replayed || ws.readyState !== WebSocket.OPEN || this.barrier || this.sending || this.pending.size || this.sessionProblem) return;
		const id = crypto.randomUUID();
		this.barrier = { id, version: this.persistence?.changeVersion ?? 0 };
		ws.send(JSON.stringify({ type: 'barrier', id }));
		this.armDeadline(ws);
	}

	/** A peer just connected and told us what it has. Only answer if we hold something it lacks. */
	private scheduleReply(vector: Uint8Array): void {
		if (this.pullTimer) return;
		this.pullTimer = setTimeout(() => {
			this.pullTimer = null;
			if (this.hasNewFor(vector)) this.send(MSG_UPDATE, Y.encodeStateAsUpdate(this.doc, vector));
		}, 250);
	}

	/** Once up to date, swap a long replay for one snapshot of everything up to `revision`.
	 *  Runs at most once per session; the server keeps the replaced entries archived. */
	private compact(ws: WebSocket): void {
		if (this.compacted || this.replayCount < COMPACT_MIN_ENTRIES || this.replayBytes < COMPACT_MIN_BYTES) return;
		this.compacted = true;
		const through = this.revision;
		const replayBytes = this.replayBytes;
		const snapshot = Y.encodeStateAsUpdate(this.doc);
		void this.key.then((key) => encryptPayload(key, frame(MSG_UPDATE, snapshot))).then((encrypted) => {
			if (!this.isCurrent(ws) || ws.readyState !== WebSocket.OPEN) return;
			if (encrypted.length + 9 > MAX_MESSAGE_BYTES || encrypted.length * 2 > replayBytes) return;
			const packet = new Uint8Array(9 + encrypted.length);
			packet.set(PACKET_MAGIC);
			packet[4] = 2;
			new DataView(packet.buffer).setUint32(5, through);
			packet.set(encrypted, 9);
			ws.send(packet);
		}).catch(() => { /* Compaction is an optimisation; the history stays valid without it. */ });
	}

	private fail(problem: SyncProblem, reconnect = true): void {
		if (this.destroyed) return;
		this.sessionProblem = problem;
		if (problem === 'full') this.holdUntil = Date.now() + ROOM_FULL_RETRY_MS;
		// a failure that will not reconnect has to stay visible, or nothing clears it when the device is back online
		this.setState({ phase: reconnect && navigator.onLine === false ? 'offline' : 'error', checking: false, problem, unverifiedSince: this.state.unverifiedSince ?? Date.now() });
		if (reconnect) {
			this.closeSocket();
			this.scheduleReconnect();
		} else this.clearDeadline();
	}

	/** The server refused this key for this room. Retrying cannot change that, so every path
	 *  that would reconnect (timers, online, foreground) stops at `denied` in `connect()`. */
	private deny(): void {
		this.denied = true;
		this.closeSocket();
		this.fail('denied', false);
	}

	private closeSocket(): void {
		const ws = this.ws;
		this.ws = null;
		this.connectingSince = null;
		this.clearTimers();
		try { ws?.close(); } catch { /* Already closed. */ }
	}

	private armDeadline(ws: WebSocket): void {
		if (this.deadline) return;
		this.deadline = setTimeout(() => {
			this.deadline = null;
			if (this.isCurrent(ws)) this.fail('timeout');
		}, TIMEOUT_MS);
	}
	private clearDeadline(): void { if (this.deadline) clearTimeout(this.deadline); this.deadline = null; }
	private clearTimers(): void {
		this.clearDeadline();
		if (this.openTimer) clearTimeout(this.openTimer);
		this.openTimer = null;
		if (this.heartbeat) clearInterval(this.heartbeat);
		if (this.pullTimer) clearTimeout(this.pullTimer);
		this.heartbeat = this.pullTimer = null;
	}
	private nextReconnectDelay(): number {
		const hold = this.holdUntil - Date.now();
		if (hold > 0) return hold;
		const delay = this.reconnectDelay;
		this.reconnectDelay = Math.min(delay * 2, 30_000);
		return delay;
	}
	private scheduleReconnect(): void {
		if (this.destroyed || this.reconnectTimer || navigator.onLine === false) return;
		const delay = this.nextReconnectDelay() * (0.8 + Math.random() * 0.4);
		this.reconnectTimer = setTimeout(() => { this.reconnectTimer = null; this.connect(); }, delay);
	}

	retry = (): void => {
		if (this.destroyed || this.isWaitingToOpen()) return;
		if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
		this.reconnectTimer = null;
		// an explicit tap overrides a full group's wait, even if connect() bails out offline
		this.holdUntil = 0;
		this.closeSocket();
		this.connect();
	};
	/** Starting over would throw away a server that is still waking up. */
	private isWaitingToOpen(): boolean {
		return this.connectingSince !== null && navigator.onLine !== false && Date.now() - this.connectingSince < OPEN_GIVE_UP_MS;
	}
	/** Network and foreground events. A held group keeps its scheduled retry instead of replaying now. */
	private reconnectUnlessHeld = (): void => {
		if (Date.now() < this.holdUntil) this.scheduleReconnect();
		else this.retry();
	};
	private handleVisibility = (): void => { if (document.visibilityState === 'visible') this.reconnectUnlessHeld(); };
	private handlePageShow = (event: PageTransitionEvent): void => { if (event.persisted) this.reconnectUnlessHeld(); };

	destroy(): void {
		this.destroyed = true;
		this.doc.off('update', this.onUpdate);
		this.unsubscribeLocal?.();
		if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
		this.closeSocket();
		this.listeners.clear();
		if (typeof window !== 'undefined') {
			window.removeEventListener('online', this.reconnectUnlessHeld);
			window.removeEventListener('offline', this.reconnectUnlessHeld);
			document.removeEventListener('visibilitychange', this.handleVisibility);
			window.removeEventListener('pageshow', this.handlePageShow);
		}
	}
}

export function createSyncProvider(doc: Y.Doc, url: string | undefined, secret: string, persistence?: RoomPersistence): EncryptedSyncProvider | null {
	if (!browser || !url) return null;
	return new EncryptedSyncProvider(doc, url, secret, persistence);
}
