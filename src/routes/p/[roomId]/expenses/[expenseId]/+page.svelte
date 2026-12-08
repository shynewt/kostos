<script lang="ts">
	import ExpenseConflict from '$lib/components/ExpenseConflict.svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { slide } from 'svelte/transition';
	import { expenseShares } from '$lib/balance';
	import ActivityList from '$lib/components/ActivityList.svelte';
	import Avatar from '$lib/components/Avatar.svelte';
	import ScreenAppBar from '$lib/components/ScreenAppBar.svelte';
	import { currencySymbolFor } from '$lib/currencies';
	import { exchangeFee, expenseBaseAmount, formatRate } from '$lib/currency-convert';
	import { isIncome } from '$lib/income';
	import { formatAmount, formatSigned } from '$lib/money';
	import { REPEAT_LABELS, repeatSummary, todayDay } from '$lib/recurring';
	import { leaveScreen } from '$lib/leave-screen';
	import { getCurrentMember } from '$lib/storage';
	import { removeExpense, restoreExpense, type RoomHandle } from '$lib/sync/doc';
	import { stopRule } from '$lib/sync/recurring';
	import { useRoom } from '$lib/sync/useRoom.svelte';
	import { showToast } from '$lib/toast.svelte';
	import type { Expense } from '$lib/types';

	const roomId = $derived(page.params.roomId ?? '');
	const expenseId = $derived(page.params.expenseId ?? '');
	const room = $derived(useRoom(roomId));
	$effect(() => room.observe());

	const handle = $derived(room.handle);
	const project = $derived(room.project);
	const members = $derived(room.members);
	const expenses = $derived(room.expenses);
	let deleting = $state(false);
	let deleteError = $state(false);

	const currentMemberId = $derived.by(() => getCurrentMember(roomId));
	const currencySymbol = $derived(room.currencySymbol);
	const currency = $derived(room.currency);
	const membersById = $derived(room.membersById);
	const expense = $derived(expenses.find((e) => e.id === expenseId));
	const rule = $derived(expense?.recurrenceId ? room.rules.find((r) => r.id === expense.recurrenceId) : undefined);
	let stopping = $state(false);
	const editEvents = $derived(
		room.activity.filter((a) => a.expenseId === expenseId && a.kind === 'expense.edit').reverse()
	);

	// a single expense reads cleanest in its own currency; the base equivalent sits under
	// the hero so it still ties back to the group balances.
	const isForeign = $derived(!!expense && expense.currency !== currency);
	const nativeCurrency = $derived(expense?.currency ?? currency);
	const nativeSymbol = $derived(
		isForeign
			? currencySymbolFor(nativeCurrency)
			: currencySymbol
	);
	const baseAmount = $derived(expense ? expenseBaseAmount(expense, currency) : 0);
	const fee = $derived(expense ? exchangeFee(expense, currency) : null);

	const category = $derived.by(() => {
		if (!expense?.categoryId || !project) return null;
		return project.categories.find((c) => c.id === expense.categoryId) ?? null;
	});

	const paymentMethod = $derived.by(() => {
		if (!expense?.paymentMethodId || !project || project.paymentMethodsEnabled === false) return null;
		return project.paymentMethods.find((m) => m.id === expense.paymentMethodId) ?? null;
	});

	const shares = $derived(expense ? expenseShares(expense) : new Map<string, number>());
	const involvedCount = $derived(expense?.splits.length ?? 0);
	const yourShareCents = $derived.by(() => {
		if (!expense || !currentMemberId) return 0;
		return shares.get(currentMemberId) ?? 0;
	});
	const yourPaidCents = $derived.by(() => {
		if (!expense || !currentMemberId) return 0;
		return expense.payments
			.filter((p) => p.memberId === currentMemberId)
			.reduce((sum, p) => sum + p.amount, 0);
	});
	const yourImpact = $derived(yourPaidCents - yourShareCents);

	const income = $derived(expense ? isIncome(expense) : false);
	// an income's amounts are stored negative; its parts are shown as plain positive figures
	const magnitude = (cents: number) => (income ? -cents : cents);

	function memberLabel(id: string): string {
		const m = membersById.get(id);
		if (!m) return '—';
		return m.id === currentMemberId ? 'You' : m.name;
	}

	function formatDate(ts: number): string {
		return new Date(ts).toLocaleDateString(undefined, {
			weekday: 'long',
			day: 'numeric',
			month: 'short',
			year: 'numeric'
		});
	}

	function shareLabelFor(memberId: string): string {
		if (!expense) return '';
		if (expense.splitMode === 'shares') {
			const split = expense.splits.find((s) => s.memberId === memberId);
			const total = expense.splits.reduce((s, x) => s + (x.shares ?? 0), 0);
			const value = split?.shares ?? 0;
			const pct = total > 0 ? Math.round((value / total) * 100) : 0;
			return `${value} share${value === 1 ? '' : 's'} · ${pct}%`;
		}
		if (expense.splitMode === 'amount') {
			return 'manual amount';
		}
		const pct = involvedCount > 0 ? Math.round((1 / involvedCount) * 100) : 0;
		return `even · ${pct}%`;
	}

	// kept outside `expense` so a retry after a failed save can still offer undo
	let deletedExpense: Expense | null = null;

	const leave = leaveScreen();

	async function onDelete() {
		if (deleting || (!expense && !deleteError)) return;
		deleting = true;
		deleteError = false;
		try {
			if (expense) {
				deletedExpense = $state.snapshot(expense);
				removeExpense(handle, expense.id);
			}
			await handle.persistence?.flush();
			if (deletedExpense) offerUndo(handle, deletedExpense);
			await leave(`/p/${roomId}/expenses`);
		} catch { deleteError = true; }
		finally { deleting = false; }
	}

	function offerUndo(roomHandle: RoomHandle, deleted: Expense) {
		showToast(isIncome(deleted) ? 'Income deleted' : 'Expense deleted', { label: 'Undo', run: () => undoDelete(roomHandle, deleted) });
	}

	async function undoDelete(roomHandle: RoomHandle, deleted: Expense) {
		restoreExpense(roomHandle, deleted);
		try {
			await roomHandle.persistence?.flush();
			showToast('Expense restored');
		} catch {
			showToast('Couldn’t save the undo on this phone', { label: 'Try again', run: () => undoDelete(roomHandle, deleted) });
		}
	}

	async function onStopRepeating() {
		if (!rule || stopping) return;
		stopping = true;
		try {
			stopRule(handle, rule.id, todayDay());
			await handle.persistence?.flush();
			showToast('Stopped repeating. Copies already added stay.');
		} catch {
			showToast('Couldn’t save that on this phone', { label: 'Try again', run: onStopRepeating });
		} finally {
			stopping = false;
		}
	}

	function formatDay(day: string): string {
		return new Date(Date.parse(day)).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
	}

	function onEdit() {
		if (!expense) return;
		goto(`/p/${roomId}/expenses/${expense.id}/edit`);
	}
</script>

<svelte:head>
	<title>{expense?.description ?? 'Expense'} · Kostos</title>
</svelte:head>

<div class="screen" data-page="expense-detail">
	<ScreenAppBar title={income ? 'Income' : 'Expense'} backHref="/p/{roomId}/expenses">
		{#snippet right()}
			<button class="icon-btn" type="button" onclick={onEdit} aria-label="Edit" disabled={!expense}>
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 20h4l11-11-4-4L4 16v4zM14 6l4 4" /></svg>
			</button>
		{/snippet}
	</ScreenAppBar>

	{#if !expense}
		<div class="scroll empty-detail">
			<div class="card">
				{#if deleting}<p class="muted">Saving the deletion…</p>
				{:else if deleteError}<p class="muted" role="alert">Couldn’t delete this on your phone. Keep the app open and try again.</p><button class="btn btn-block" type="button" onclick={onDelete}>Try again</button>
				{:else}<p class="muted">Expense not found. It may have been deleted on another device.</p>{/if}
				<a href="/p/{roomId}/expenses" class="btn btn-block back-btn">Back to expenses</a>
			</div>
		</div>
	{:else}
		<div class="scroll">
			<ExpenseConflict {room} {expenseId} />
			<section class="hero">
				<div class="row gap-12 hero-top">
					<span class="cat-tile hero-icon">{category?.emoji ?? '📦'}</span>
					<div class="col">
						<div class="hero-meta">{category?.name ?? 'Uncategorised'} · {formatDate(expense.date)}</div>
						<div class="h2 hero-title">{expense.description || (income ? 'Income' : 'Expense')}</div>
					</div>
				</div>
				<div class="hero-amount" class:tone-owed={income}>
					<span class="hero-sym">{income ? '+' : ''}{nativeSymbol}</span>{formatAmount(magnitude(expense.amount), "", nativeCurrency)}
				</div>
				{#if isForeign}
					<div class="dim mono hero-fx">
						{expense.chargedAmount !== undefined ? '=' : '≈'} {formatAmount(magnitude(baseAmount), currencySymbol, currency)}
						{#if expense.exchangeRate}· 1 {nativeCurrency} = {formatRate(expense.exchangeRate)} {currency}{/if}
					</div>
					{#if fee && Math.abs(fee.percent) >= 0.05}
						<div class="mono hero-fee" class:over={fee.fee > 0} class:under={fee.fee < 0}>
							{fee.fee > 0 ? '+' : '−'}{formatAmount(Math.abs(fee.fee), currencySymbol, currency)}
							({Math.abs(fee.percent).toFixed(1)}%) {fee.fee > 0 ? 'above' : 'below'} the market rate of {formatRate(
								expense.marketRate!
							)}
						</div>
					{/if}
				{/if}
				<div class="row gap-8 hero-stickers">
					{#if income}<span class="sticker sticker-on">INCOME</span>{/if}
					{#each expense.payments as p, idx (idx)}
						<span class="sticker">
							<Avatar member={membersById.get(p.memberId)} size="xs" />
							{memberLabel(p.memberId)}
							{#if expense.payments.length > 1}
								<span class="dim">{formatAmount(magnitude(p.amount), nativeSymbol, nativeCurrency)}</span>
							{/if}
						</span>
					{/each}
					{#if expense.splitMode !== 'even'}
						<span class="sticker">{expense.splitMode.toUpperCase()}</span>
					{/if}
					{#if paymentMethod}
						<span class="sticker">{paymentMethod.emoji} {paymentMethod.name}</span>
					{/if}
				</div>
			</section>

			{#if currentMemberId}
				{@const inExpense = expense.splits.some((s) => s.memberId === currentMemberId)}
				{#if inExpense || yourPaidCents !== 0}
					<section class="card share-callout">
						<div class="row between">
							<div class="col">
								<div class="eyebrow share-eyebrow">Your share</div>
								<div class="num share-amount">{formatAmount(magnitude(yourShareCents), nativeSymbol, nativeCurrency)}</div>
								<div class="dim mono share-sub">{shareLabelFor(currentMemberId)}</div>
							</div>
							<div class="col" style="align-items: flex-end;">
								<div class="dim mono share-eyebrow">Impact on balance</div>
								<div
									class="num share-impact"
									class:tone-owed={yourImpact > 0}
									class:tone-owe={yourImpact < 0}
								>
									{formatSigned(yourImpact, nativeSymbol, nativeCurrency)}
								</div>
							</div>
						</div>
					</section>
				{/if}
			{/if}

			<div class="section-head">
				<div class="eyebrow">Breakdown</div>
				<span class="dim mono">{involvedCount} INVOLVED</span>
			</div>
			<div class="card breakdown">
				{#each expense.splits as s, i (s.memberId)}
					{@const member = membersById.get(s.memberId)}
					{@const paid = expense.payments.some((p) => p.memberId === s.memberId)}
					{@const cents = shares.get(s.memberId) ?? 0}
					{#if i > 0}<hr class="hairline" style="margin-left: 56px;" />{/if}
					<div class="row gap-10 breakdown-row">
						<Avatar member={member} size="sm" />
						<div class="col" style="flex: 1;">
							<div class="row gap-6">
								<span class="breakdown-name">{memberLabel(s.memberId)}</span>
								{#if paid}<span class="sticker sticker-on paid-tag">{income ? 'RECEIVED' : 'PAID'}</span>{/if}
							</div>
							<div class="dim mono breakdown-meta">{shareLabelFor(s.memberId)}</div>
						</div>
						<span class="num breakdown-amount">{formatAmount(magnitude(cents), nativeSymbol, nativeCurrency)}</span>
					</div>
				{/each}
			</div>

			{#if rule && rule.endDay === undefined}
				<section class="card repeat-card" data-testid="repeat-card">
					<svg class="repeat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2l3 3-3 3" /><path d="M4 11V9a4 4 0 0 1 4-4h12" /><path d="M7 22l-3-3 3-3" /><path d="M20 13v2a4 4 0 0 1-4 4H4" /></svg>
					<div class="col repeat-text">
						<span class="repeat-title">Repeats {REPEAT_LABELS[rule.frequency].toLowerCase()}</span>
						<span class="dim repeat-sub">{repeatSummary(rule.frequency, rule.startDay)}</span>
					</div>
					<button class="btn repeat-stop" type="button" onclick={onStopRepeating} disabled={stopping}>Stop repeating</button>
				</section>
			{:else if rule?.endDay}
				<p class="dim repeat-stopped">Repeated {REPEAT_LABELS[rule.frequency].toLowerCase()} until {formatDay(rule.endDay)}</p>
			{/if}
			{#if !expense.isSettlement && (!rule || rule.endDay)}
				<a class="btn repeat-start" href="/p/{roomId}/expenses/{expense.id}/edit?open=repeat">
					<svg class="repeat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2l3 3-3 3" /><path d="M4 11V9a4 4 0 0 1 4-4h12" /><path d="M7 22l-3-3 3-3" /><path d="M20 13v2a4 4 0 0 1-4 4H4" /></svg>
					Repeat this {income ? 'income' : 'expense'}
				</a>
			{/if}

			{#if expense.notes}
				<div class="card notes-card">
					<div class="eyebrow" style="margin-bottom: 8px;">Note</div>
					<p class="notes-body">{expense.notes}</p>
				</div>
			{/if}

			<div class="card audit-card">
				<div class="row between audit-row">
					<span class="dim mono audit-label">Added by</span>
					<span class="audit-value">{memberLabel(expense.createdBy)}</span>
				</div>
				<hr class="hairline" />
				<div class="row between audit-row">
					<span class="dim mono audit-label">Created</span>
					<span class="audit-value">{formatDate(expense.createdAt)}</span>
				</div>
				{#if editEvents.length > 0}
					<hr class="hairline" />
					<div class="audit-edits">
						<span class="dim mono audit-label edits-label">Edits</span>
						<ActivityList events={editEvents} {membersById} {currentMemberId} />
					</div>
				{/if}
			</div>

			{#if deleteError}
				<p class="delete-error" role="alert" transition:slide={{ duration: 160 }}>Couldn’t delete this on your phone. The expense is still here, so you can try again.</p>
			{/if}
			<div class="row gap-8 action-row">
				<button class="btn action-btn" type="button" onclick={onEdit}>
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 20h4l11-11-4-4L4 16v4zM14 6l4 4" /></svg>
					<span>Edit</span>
				</button>
				<button class="btn action-btn delete-btn" type="button" onclick={onDelete}>
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13" /></svg>
					<span>{deleting ? 'Deleting…' : deleteError ? 'Try again' : 'Delete'}</span>
				</button>
			</div>
		</div>
	{/if}
</div>

<style>
	.delete-error {
		margin: 0 0 10px;
		padding: 10px 12px;
		border-radius: var(--radius-sm);
		background: color-mix(in oklab, var(--warn) 14%, transparent);
		font-size: 13px;
		line-height: 1.45;
	}

	.empty-detail {
		padding-top: 24px;
	}

	.back-btn {
		margin-top: 14px;
	}

	.hero {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 8px 0 18px;
	}

	.hero-top {
		align-items: center;
	}

	.hero-icon {
		width: 56px;
		height: 56px;
		border-radius: 18px;
		font-size: 26px;
		background: color-mix(in oklab, var(--accent) 16%, transparent);
	}

	.hero-meta {
		font-size: 13px;
		color: var(--ink-2);
	}

	.hero-title {
		margin-top: 2px;
	}

	.hero-amount {
		font-family: var(--font-display);
		font-size: 56px;
		line-height: 1;
		letter-spacing: -0.02em;
	}

	.hero-sym {
		color: var(--ink-2);
		font-size: 28px;
	}

	.hero-fx {
		font-size: 12px;
		margin-top: 6px;
	}

	.hero-fee {
		font-size: 11px;
		line-height: 1.4;
		margin-top: -2px;
		color: var(--ink-2);
	}

	.hero-fee.over {
		color: var(--owe);
	}

	.hero-fee.under {
		color: var(--owed);
	}

	.hero-stickers {
		flex-wrap: wrap;
		align-items: center;
	}

	.share-callout {
		background: color-mix(in oklab, var(--accent) 8%, var(--bg-2));
		border: 1px solid color-mix(in oklab, var(--accent) 30%, var(--line));
	}

	.share-eyebrow {
		color: var(--accent);
	}

	.share-amount {
		font-size: 26px;
		font-weight: 600;
		margin-top: 6px;
	}

	.share-sub {
		font-size: 11px;
		margin-top: 4px;
	}

	.share-impact {
		font-size: 18px;
		font-weight: 600;
		margin-top: 6px;
	}

	.breakdown {
		padding: 4px;
	}

	.breakdown-row {
		padding: 12px;
	}

	.breakdown-name {
		font-size: 14px;
		font-weight: 600;
	}

	.paid-tag {
		padding: 1px 6px;
		font-size: 9px;
	}

	.breakdown-meta {
		font-size: 11px;
		margin-top: 2px;
	}

	.breakdown-amount {
		font-weight: 500;
	}

	.notes-card {
		margin-top: 10px;
	}

	.repeat-card {
		display: flex;
		align-items: center;
		gap: 12px;
		margin-top: 10px;
		padding: 12px 14px;
	}

	.repeat-icon {
		width: 18px;
		height: 18px;
		flex-shrink: 0;
		color: var(--accent);
	}

	.repeat-text {
		flex: 1;
		min-width: 0;
		gap: 2px;
	}

	.repeat-title {
		font-size: 14px;
		font-weight: 600;
	}

	.repeat-sub {
		font-size: 12px;
		line-height: 1.4;
	}

	.repeat-stop {
		flex-shrink: 0;
		padding: 8px 12px;
		font-size: 13px;
	}

	.repeat-start {
		display: flex;
		width: fit-content;
		margin: 6px auto 22px;
		padding: 10px 18px;
		font-size: 14px;
		text-decoration: none;
		transition: border-color 0.12s ease;
	}

	@media (hover: hover) {
		.repeat-start:hover {
			border-color: var(--accent);
		}
	}

	.repeat-start .repeat-icon {
		width: 16px;
		height: 16px;
	}

	.repeat-stopped {
		margin: 10px 2px 0;
		font-size: 12px;
	}

	.notes-body {
		font-size: 13px;
		line-height: 1.5;
		color: var(--ink-2);
		margin: 0;
	}

	.audit-card {
		margin-top: 10px;
		padding: 4px;
	}

	.audit-row {
		padding: 12px;
	}

	.audit-label {
		font-size: 11px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.audit-value {
		font-size: 12px;
	}

	/* line the edits label + rows up with the 16px inset of the rows above
	   (4px card padding + 12px). the activity rows carry their own 4px, so the
	   wrapper adds 8px to land the avatar and time at the same edges. */
	.audit-edits {
		padding: 10px 8px 6px;
	}

	.edits-label {
		display: block;
		padding-left: 4px;
		margin-bottom: 4px;
	}

	.action-row {
		margin-top: 14px;
	}

	.action-btn {
		flex: 1;
	}

	.delete-btn {
		color: var(--owe);
	}
</style>
