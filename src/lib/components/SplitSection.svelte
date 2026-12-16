<script lang="ts">
	import Avatar from './Avatar.svelte';
	import FillRowButton from './FillRowButton.svelte';
	import { longPress } from '$lib/actions/longPress';
	import { mathInput } from '$lib/actions/mathInput';
	import { formatAmount } from '$lib/money';
	import type { Member, SplitMode } from '$lib/types';

	type Props = {
		members: Member[];
		amountCents: number;
		symbol: string;
		currency: string;
		currentMemberId: string | null;
		splitMode: SplitMode;
		involved: Set<string>;
		shares: Record<string, number>;
		amounts: Record<string, string>;
		memberShares: Map<string, number>;
		remaining: number;
		totalShares: number;
		emptyInvolvedCount: number;
		canAutoFill: boolean;
		onSetSplitMode: (mode: SplitMode) => void;
		onToggleMember: (id: string) => void;
		onSetInvolved: (ids: string[]) => void;
		onSetShare: (id: string, shares: number) => void;
		onUpdateAmount: (id: string, value: string) => void;
		onAutoFillRest: () => void;
		onFillSplitRow: (id: string) => void;
		/** "Saved as …" per member whose typed amount gets rounded on save */
		roundingNotes?: Record<string, string>;
	};

	let {
		members,
		amountCents,
		symbol,
		currency,
		currentMemberId,
		splitMode,
		involved,
		shares,
		amounts,
		memberShares,
		remaining,
		totalShares,
		emptyInvolvedCount,
		canAutoFill,
		onSetSplitMode,
		onToggleMember,
		onSetInvolved,
		onSetShare,
		onUpdateAmount,
		onAutoFillRest,
		onFillSplitRow,
		roundingNotes = {}
	}: Props = $props();

	const involvedList = $derived(members.filter((m) => involved.has(m.id)));

	// empty and zero wait for blur: zero unticks the person, and that shouldn't happen mid-typing
	function typeShare(id: string, field: HTMLInputElement) {
		if (!/^\d*$/.test(field.value)) field.value = String(shares[id] ?? 1);
		else if (Number(field.value) > 0) onSetShare(id, Number(field.value));
	}

	function settleShare(id: string, field: HTMLInputElement) {
		if (/^0+$/.test(field.value)) onSetShare(id, 0);
		else field.value = String(shares[id] ?? 1);
	}
	const isEveryoneIn = $derived(involvedList.length === members.length);
</script>

<div class="card split-card">
	<div class="row between" style="margin-bottom: 12px;">
		<div class="eyebrow">Split</div>
		{#if members.length > 2}
			<button
				type="button"
				class="split-summary"
				role="checkbox"
				aria-checked={isEveryoneIn ? 'true' : involvedList.length === 0 ? 'false' : 'mixed'}
				aria-label="Everyone, {involvedList.length} of {members.length} people included"
				onclick={() => onSetInvolved(isEveryoneIn ? [] : members.map((m) => m.id))}
			>
				<span class="dim">{involvedList.length} of {members.length} people</span>
				<span class="everyone-box" class:on={involvedList.length > 0} aria-hidden="true">
					{#if isEveryoneIn}
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7" /></svg>
					{:else if involvedList.length > 0}
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"><path d="M6 12h12" /></svg>
					{/if}
				</span>
			</button>
		{:else}
			<!-- with two people, ticking the other row is already one tap -->
			<div class="dim split-count">{involvedList.length} of {members.length} people</div>
		{/if}
	</div>

	<div class="row gap-6 split-tabs">
		<button
			type="button"
			class="split-tab"
			class:on={splitMode === 'even'}
			onclick={() => onSetSplitMode('even')}
		>
			<span class="split-tab-head">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 4v16M6 7h12M4 11l2-4 2 4a2 2 0 1 1-4 0zM16 11l2-4 2 4a2 2 0 1 1-4 0z" /></svg>
				<span class="split-tab-label">Evenly</span>
			</span>
			<span class="split-tab-sub">equal parts</span>
		</button>
		<button
			type="button"
			class="split-tab"
			class:on={splitMode === 'shares'}
			onclick={() => onSetSplitMode('shares')}
		>
			<span class="split-tab-head">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 18L18 6" /><circle cx="7.5" cy="7.5" r="2" /><circle cx="16.5" cy="16.5" r="2" /></svg>
				<span class="split-tab-label">Shares</span>
			</span>
			<span class="split-tab-sub">by ratio</span>
		</button>
		<button
			type="button"
			class="split-tab"
			class:on={splitMode === 'amount'}
			onclick={() => onSetSplitMode('amount')}
		>
			<span class="split-tab-head">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="7" width="18" height="10" rx="2" /><circle cx="12" cy="12" r="2.5" /></svg>
				<span class="split-tab-label">Amounts</span>
			</span>
			<span class="split-tab-sub">precise</span>
		</button>
	</div>

	{#if canAutoFill}
		<button type="button" class="auto-fill" onclick={onAutoFillRest}>
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.6"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<path d="M11 3l1.5 4.5L17 9l-4.5 1.5L11 15l-1.5-4.5L5 9l4.5-1.5z" />
				<path d="M18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8z" />
			</svg>
			<span class="auto-fill-text">
				Split the remaining <span class="num">{formatAmount(remaining, symbol, currency)}</span> among
				{emptyInvolvedCount} {emptyInvolvedCount === 1 ? 'person' : 'people'}
			</span>
		</button>
	{/if}

	<div class="col gap-8 member-list">
		{#each members as m (m.id)}
			{@const isIn = involved.has(m.id)}
			{@const portion = memberShares.get(m.id) ?? 0}
			{@const memberShare = shares[m.id] ?? 0}
			<div class="member-row" class:dim={!isIn} use:longPress={() => onSetInvolved([m.id])}>
				<button
					type="button"
					class="checkbox"
					class:on={isIn}
					aria-checked={isIn}
					role="checkbox"
					aria-label={isIn ? `Remove ${m.name}` : `Include ${m.name}`}
					onclick={() => onToggleMember(m.id)}
				>
					{#if isIn}
						<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7" /></svg>
					{/if}
				</button>
				<Avatar member={m} size="sm" />
				<div class="member-info">
					<span class="member-line">
						<span class="member-name">{m.name}</span>
						{#if m.id === currentMemberId}<span class="you-tag">You</span>{/if}
					</span>
					{#if isIn && splitMode === 'shares'}
						<span class="member-sub">
							<span class="num">{formatAmount(portion, symbol, currency)}</span>
							<span class="share-percent">{totalShares > 0 ? Math.round((memberShare / totalShares) * 100) : 0}%</span>
						</span>
					{/if}
				</div>
				{#if !isIn}
					<span class="dim mono dash">—</span>
				{:else if splitMode === 'even'}
					<span class="num member-amount">{formatAmount(portion, symbol, currency)}</span>
				{:else if splitMode === 'shares'}
					<div class="stepper" data-no-hold>
						<button type="button" class="step-btn" disabled={memberShare <= 1} onclick={() => onSetShare(m.id, memberShare - 1)} aria-label="Decrease shares">−</button>
						<input
							class="num share-value"
							value={memberShare}
							inputmode="numeric"
							maxlength="3"
							autocomplete="off"
							aria-label="Shares for {m.name}"
							onfocus={(e) => e.currentTarget.select()}
							oninput={(e) => typeShare(m.id, e.currentTarget)}
							onblur={(e) => settleShare(m.id, e.currentTarget)}
						/>
						<button type="button" class="step-btn" onclick={() => onSetShare(m.id, memberShare + 1)} aria-label="Increase shares">+</button>
					</div>
				{:else}
					<div class="split-amount-wrap" data-no-hold>
						<input
							class="input amount-input-sm mono"
							value={amounts[m.id] ?? ''}
							use:mathInput
							oninput={(e) => onUpdateAmount(m.id, e.currentTarget.value)}
							placeholder="0.00"
							inputmode="decimal"
							autocomplete="off"
							aria-label="Amount for {m.name}"
						/>
						<FillRowButton onfill={() => onFillSplitRow(m.id)} />
					</div>
				{/if}
			</div>
			{#if isIn && roundingNotes[m.id]}
				<p class="dim mono rounding-note">{roundingNotes[m.id]}</p>
			{/if}
		{/each}
	</div>

	<hr class="hairline" style="margin: 14px 0 12px;" />
	<div class="row between sanity">
		<div class="row gap-6">
			<span class="dim mono">SUM</span>
			<span class="num sanity-value">{formatAmount(amountCents, symbol, currency)}</span>
		</div>
		{#if splitMode === 'amount'}
			<div class="row gap-6">
				<span class="dim mono">REMAINING</span>
				<span
					class="num sanity-value"
					class:tone-owed={remaining === 0}
					class:tone-owe={remaining !== 0}
				>{formatAmount(remaining, symbol, currency)}</span>
			</div>
		{:else if splitMode === 'shares' && totalShares > 0}
			<div class="row gap-6">
				<span class="dim mono">{totalShares} {totalShares === 1 ? 'SHARE' : 'SHARES'} OF</span>
				<span class="num sanity-value">{formatAmount(Math.trunc(amountCents / totalShares), symbol, currency)}</span>
			</div>
		{:else if involvedList.length > 0}
			<div class="row gap-6">
				<span class="dim mono">PER PERSON</span>
				<span class="num sanity-value">
					{formatAmount(Math.trunc(amountCents / involvedList.length), symbol, currency)}
				</span>
			</div>
		{/if}
	</div>
</div>

<style>
	.split-card {
		padding: 16px;
	}

	.split-summary {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 28px;
		margin: -6px 0;
		padding: 0;
		border: 0;
		background: transparent;
		font: inherit;
		font-size: 12px;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	.split-count {
		font-size: 12px;
	}

	.split-summary:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
		border-radius: 6px;
	}

	/* ticked for everyone, a dash for some, empty for nobody; kept grey so the header stays quiet next to the filled row checkboxes */
	.everyone-box {
		display: grid;
		place-items: center;
		width: 16px;
		height: 16px;
		border: 1.5px solid var(--line-2);
		border-radius: 5px;
		color: var(--ink-2);
	}

	.everyone-box.on {
		border-color: var(--ink-3);
	}

	.everyone-box svg {
		width: 10px;
		height: 10px;
	}

	.split-tabs {
		margin-bottom: 14px;
	}

	.split-tab {
		flex: 1 1 0;
		min-width: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 3px;
		padding: 9px 6px;
		border-radius: 14px;
		background: var(--bg);
		color: var(--ink-2);
		border: 1px solid var(--line);
		cursor: pointer;
		font-family: inherit;
	}

	.split-tab.on {
		background: var(--accent);
		color: var(--accent-ink);
		border-color: var(--accent);
	}

	.split-tab-head {
		display: inline-flex;
		align-items: center;
		gap: 5px;
	}

	.split-tab svg {
		width: 15px;
		height: 15px;
	}

	/* three tabs on a 320px phone are about 64px wide inside: "Amounts" only fits without its icon */
	@media (max-width: 340px) {
		.split-tab svg {
			display: none;
		}
	}

	.split-tab-label {
		font-size: 12px;
		font-weight: 600;
	}

	.split-tab-sub {
		font-size: 10px;
		font-family: var(--font-mono);
		opacity: 0.75;
	}

	.auto-fill {
		display: flex;
		align-items: center;
		gap: 10px;
		width: 100%;
		padding: 10px 12px;
		margin-bottom: 12px;
		background: color-mix(in oklab, var(--accent) 10%, transparent);
		border: 1px dashed color-mix(in oklab, var(--accent) 50%, transparent);
		border-radius: var(--radius);
		color: var(--ink);
		cursor: pointer;
		font: inherit;
		text-align: left;
		transition: background 0.12s ease, border-color 0.12s ease;
	}

	@media (hover: hover) {
		.auto-fill:hover {
			background: color-mix(in oklab, var(--accent) 18%, transparent);
			border-color: var(--accent);
		}
	}

	.auto-fill svg {
		width: 18px;
		height: 18px;
		color: var(--accent);
		flex-shrink: 0;
	}

	.auto-fill-text {
		font-size: 12px;
		line-height: 1.4;
		color: var(--ink-2);
	}

	.auto-fill-text .num {
		color: var(--ink);
		font-weight: 600;
	}

	.member-list {
		gap: 12px;
	}

	.rounding-note {
		margin: 2px 0 0;
		font-size: 11px;
		text-align: right;
	}

	/* holding a row picks only that person; the hold shouldn't also select their name */
	.member-row input {
		user-select: text;
		-webkit-user-select: text;
	}

	.checkbox {
		width: 20px;
		height: 20px;
		border-radius: 6px;
		border: 1.5px solid var(--line-2);
		background: transparent;
		color: var(--accent-ink);
		display: grid;
		place-items: center;
		flex-shrink: 0;
		cursor: pointer;
		padding: 0;
	}

	.checkbox.on {
		background: var(--accent);
		border-color: var(--accent);
	}

	.member-row {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 44px;
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
	}

	.member-info {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.member-line {
		display: flex;
		align-items: center;
		gap: 6px;
		min-width: 0;
	}

	.member-name {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		font-size: 14px;
		font-weight: 500;
	}

	.dim .member-name {
		color: var(--ink-3);
	}

	.you-tag {
		flex-shrink: 0;
		padding: 1px 5px;
		border: 1px solid var(--line-2);
		border-radius: 5px;
		font-family: var(--font-mono);
		font-size: 9px;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--ink-3);
	}

	.member-sub {
		display: flex;
		gap: 6px;
		font-size: 12px;
		font-weight: 600;
		color: var(--ink-2);
	}

	.share-percent {
		font-family: var(--font-mono);
		font-weight: 500;
		color: var(--ink-3);
	}

	.member-amount {
		min-width: 64px;
		text-align: right;
		font-weight: 600;
		font-size: 13px;
	}

	/* one pill for − value +, the same width on every row so they line up at the right edge */
	.stepper {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		border: 1px solid var(--line);
		border-radius: 999px;
		background: var(--bg);
		transition: border-color 0.12s ease;
	}

	.stepper:focus-within {
		border-color: var(--accent);
	}

	.step-btn {
		width: 36px;
		height: 36px;
		padding: 0;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: var(--ink);
		font: inherit;
		font-size: 18px;
		font-weight: 600;
		line-height: 1;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	.step-btn:active:not(:disabled) {
		background: color-mix(in oklab, var(--ink) 8%, transparent);
	}

	.step-btn:disabled {
		color: var(--ink-3);
		opacity: 0.4;
		cursor: default;
	}

	.share-value {
		width: 34px;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--ink);
		font: inherit;
		font-size: 15px;
		font-weight: 700;
		text-align: center;
	}

	.share-value:focus {
		outline: none;
	}

	@media (max-width: 359px) {
		.member-row {
			gap: 8px;
		}

		.step-btn {
			width: 32px;
		}

		.share-value {
			width: 30px;
		}
	}

	.dash {
		font-size: 11px;
	}

	.amount-input-sm {
		width: 100%;
		padding: 8px 30px 8px 10px;
		font-size: 13px;
		text-align: right;
	}

	.split-amount-wrap {
		position: relative;
		width: 110px;
	}

	.sanity {
		font-size: 12px;
		flex-wrap: wrap;
		gap: 12px;
	}

	.sanity-value {
		font-weight: 600;
	}

	/* on a narrow phone the second figure wraps; it stays on the right, under its column */
	.sanity > :last-child {
		margin-left: auto;
	}
</style>
