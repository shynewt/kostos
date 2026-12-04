<script lang="ts">
	import Logo from '$lib/components/Logo.svelte';
	import Wordmark from '$lib/components/Wordmark.svelte';
	import GithubMark from './GithubMark.svelte';
	import { SOURCE_URL } from './links';
</script>

<nav class="top-bar" aria-label="Kostos">
	<a class="logo" href="/">
		<Logo size={36} />
		<Wordmark height={17} />
	</a>
	<a class="source" href={SOURCE_URL} target="_blank" rel="noopener"><GithubMark />GitHub</a>
</nav>

<style>
	.top-bar { display: flex; align-items: center; justify-content: space-between; width: min(100% - 2.25rem, 64rem); margin-inline: auto; padding-block: 1.25rem; }
	.logo { display: flex; align-items: center; gap: 0.6rem; color: var(--ink); text-decoration: none; }
	.source { display: inline-flex; align-items: center; gap: 0.45rem; color: var(--ink-2); font-size: 0.9rem; text-decoration: none; }
	@media (hover: hover) {
		.source:hover { color: var(--ink); }
	}
</style>
