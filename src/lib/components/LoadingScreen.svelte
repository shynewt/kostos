<script lang="ts">
	import Logo from './Logo.svelte';

	type Props = {
		label?: string;
		hint?: string;
	};

	let { label, hint }: Props = $props();
</script>

<div class="screen loading-screen">
	<div class="loading-mark"><Logo size={64} /></div>
	{#if label}<p class="dim mono loading-label">{label}</p>{/if}
	{#if hint}<p class="dim loading-hint">{hint}</p>{/if}
</div>

<style>
	.loading-screen {
		justify-content: center;
		align-items: center;
		text-align: center;
		gap: 14px;
		padding: 24px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.loading-mark { animation: pulse 1.4s ease-in-out infinite; }
	}

	.loading-label {
		font-size: 12px;
		letter-spacing: 0.06em;
		margin: 0;
	}

	.loading-hint {
		font-size: 12px;
		max-width: 280px;
		line-height: 1.5;
		margin: 0;
	}

	@keyframes pulse {
		0%, 100% { transform: scale(0.92); opacity: 0.75; }
		50% { transform: scale(1); opacity: 1; }
	}
</style>
