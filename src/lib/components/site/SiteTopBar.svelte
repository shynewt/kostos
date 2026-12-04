<script lang="ts">
	import Logo from '$lib/components/Logo.svelte';
	import Wordmark from '$lib/components/Wordmark.svelte';
	import { SOURCE_URL } from './links';
</script>

<nav class="top-bar" aria-label="Kostos">
	<a class="logo" href="/">
		<Logo size={36} />
		<Wordmark height={17} />
	</a>
	<a class="source" href={SOURCE_URL} target="_blank" rel="noopener">GitHub</a>
</nav>

<style>
	.top-bar { display: flex; align-items: center; justify-content: space-between; width: min(100% - 2rem, 68rem); margin-inline: auto; padding-block: 1.25rem; }
	.logo { display: flex; align-items: center; gap: 0.6rem; color: var(--ink); text-decoration: none; }
	.source { color: var(--ink-2); font-size: 0.9rem; text-decoration: none; }
	@media (hover: hover) {
		.source:hover { color: var(--ink); }
	}
</style>
