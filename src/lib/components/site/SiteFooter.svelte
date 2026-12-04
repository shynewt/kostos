<script lang="ts">
	import { version } from '$app/environment';
	import Logo from '$lib/components/Logo.svelte';
	import Wordmark from '$lib/components/Wordmark.svelte';
	import { GUIDE_LINKS, SOURCE_URL } from './links';
</script>

<footer class="footer">
	<div class="about">
		<a class="brand" href="/"><Logo size={32} /><Wordmark height={14} /></a>
		<p>Split group expenses with friends. Free and open source.</p>
	</div>
	<nav class="column" aria-labelledby="footer-guides">
		<h2 id="footer-guides">Guides</h2>
		{#each GUIDE_LINKS as link (link.href)}<a href={link.href}>{link.label}</a>{/each}
	</nav>
	<nav class="column" aria-labelledby="footer-project">
		<h2 id="footer-project">Project</h2>
		<a href={SOURCE_URL} target="_blank" rel="noopener">Source code on GitHub</a>
		<a href="{SOURCE_URL}#docker--self-host" target="_blank" rel="noopener">Host it yourself</a>
		<a href="{SOURCE_URL}/blob/main/LICENSE" target="_blank" rel="noopener">AGPL-3.0 license</a>
	</nav>
	<p class="version">Kostos v{version}</p>
</footer>

<style>
	.footer {
		display: grid; gap: 1.75rem 2rem; width: min(100% - 2.25rem, 64rem); margin: 5rem auto 0; padding-top: 2rem;
		border-top: 1px solid var(--line); color: var(--ink-2); font-size: 0.9rem;
	}
	@media (min-width: 44rem) { .footer { grid-template-columns: 1.4fr 1fr 1fr; } }
	.brand { display: inline-flex; align-items: center; gap: 0.6rem; color: var(--ink); text-decoration: none; }
	.about p { margin: 0.75rem 0 0; max-width: 18rem; line-height: 1.45; }
	.column { display: grid; align-content: start; gap: 0.55rem; }
	h2 {
		margin: 0 0 0.2rem; font-family: var(--font-mono); font-size: 0.72rem; font-weight: 500; letter-spacing: 0.14em;
		text-transform: uppercase; color: var(--ink-3);
	}
	.column a { width: fit-content; color: var(--ink); text-decoration: none; }
	@media (hover: hover) {
		.column a:hover { text-decoration: underline; text-underline-offset: 3px; }
	}
	.column a:focus-visible, .brand:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; border-radius: 4px; }
	.version { grid-column: 1 / -1; margin: 0; font-family: var(--font-mono); font-size: 0.75rem; color: var(--ink-3); }
</style>
