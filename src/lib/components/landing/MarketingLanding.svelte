<script lang="ts">
	import type { Snippet } from 'svelte';
	import SiteFooter from '$lib/components/site/SiteFooter.svelte';
	import SiteTopBar from '$lib/components/site/SiteTopBar.svelte';
	import GithubMark from '$lib/components/site/GithubMark.svelte';
	import { SOURCE_URL } from '$lib/components/site/links';
	import LandingIcon from './LandingIcon.svelte';
	import { FACTS, FAQS, MORE_FEATURES, SHOWCASE } from './content';

	type Props = {
		inviteOpen: boolean;
		inviteForm: Snippet;
		demoLoading: boolean;
		onTryDemo: () => void;
	};

	let { inviteOpen = $bindable(), inviteForm, demoLoading, onTryDemo }: Props = $props();
</script>

<div class="marketing">
	<SiteTopBar />

	<header class="wrap hero">
		<h1>Split group expenses with friends.</h1>
		<p class="lede">Add what you paid. Kostos shows <strong>who owes whom</strong>, and the fewest transfers to settle up.</p>
		<div class="actions">
			<a class="cta primary" href="/new">Create a group</a>
			<button type="button" class="cta secondary" aria-expanded={inviteOpen} onclick={() => (inviteOpen = !inviteOpen)}>Join a group</button>
			{#if inviteOpen}<div class="invite">{@render inviteForm()}</div>{/if}
			<button type="button" class="demo" onclick={onTryDemo} disabled={demoLoading}>
				{#if demoLoading}Loading the demo…{:else}Just looking? <strong>Try the live demo</strong>{/if}
			</button>
		</div>
		<ul class="facts" aria-label="Highlights">
			{#each FACTS as fact (fact.title)}
				<li><strong><LandingIcon name={fact.icon} size={20} />{fact.title}</strong><span>{fact.detail}</span></li>
			{/each}
		</ul>
	</header>

	<div class="wrap showcase">
		{#each SHOWCASE as feature (feature.title)}
			<section class="tile">
				<div class="copy">
					<h2><span class="badge"><LandingIcon name={feature.icon} size={18} /></span>{feature.title}</h2>
					<p>{#each feature.body.split('`') as part, partIndex (partIndex)}{#if partIndex % 2 === 1}<code>{part}</code>{:else}{part}{/if}{/each}</p>
				</div>
				<img class="shot" src={feature.image} width={feature.width} height={feature.height} alt={feature.alt} loading="lazy" decoding="async" />
			</section>
		{/each}
		<section class="tile demo-tile">
			<div class="copy">
				<h2><span class="badge"><LandingIcon name="play" size={16} /></span>Try it first</h2>
				<p>Open a sample group full of expenses and tap around before you start your own.</p>
				<button type="button" class="cta primary tile-demo" onclick={onTryDemo} disabled={demoLoading}>
					{#if demoLoading}Loading…{:else}Open the demo{/if}
				</button>
			</div>
			<img class="shot" src="/landing/expenses.webp" width="780" height="900" alt="The demo group’s expense list" loading="lazy" decoding="async" />
		</section>
	</div>

	<section class="wrap more" aria-labelledby="more">
		<h2 id="more">Also in Kostos</h2>
		<ul>
			{#each MORE_FEATURES as feature (feature.label)}<li><LandingIcon name={feature.icon} size={22} />{feature.label}</li>{/each}
		</ul>
	</section>

	<section class="wrap open-source" aria-labelledby="open-source">
		<div class="open-source-copy">
			<p class="eyebrow">Open source</p>
			<h2 id="open-source">Nothing hidden</h2>
			<p>All of Kostos is public on GitHub. Check how your data is handled, suggest a change, or run your own copy.</p>
			<div class="row-actions">
				<a class="cta primary" href={SOURCE_URL} target="_blank" rel="noopener"><GithubMark />See the code</a>
				<a class="cta secondary" href="{SOURCE_URL}#docker--self-host" target="_blank" rel="noopener">Host it yourself</a>
			</div>
		</div>
		<figure class="terminal">
			<figcaption>Your own server, one command</figcaption>
			<pre><code><span class="prompt" aria-hidden="true">$ </span>docker run -d -p 8080:8080 \
    -v kostos-data:/data \
    --restart unless-stopped \
    ghcr.io/shynewt/kostos:3</code></pre>
		</figure>
	</section>

	<section class="wrap faq" aria-labelledby="faq">
		<h2 id="faq">Questions</h2>
		<div class="faq-list">
			{#each FAQS as item (item.question)}
				<details name="faq">
					<summary>{item.question}</summary>
					<p>{item.answer}</p>
				</details>
			{/each}
		</div>
		<nav class="compare" aria-labelledby="compare">
			<h3 id="compare">Coming from another app?</h3>
			<a href="/splitwise-alternative">Kostos vs Splitwise <span aria-hidden="true">→</span></a>
			<a href="/tricount-alternative">Kostos vs Tricount <span aria-hidden="true">→</span></a>
		</nav>
	</section>

	<section class="wrap closing" aria-labelledby="start">
		<h2 id="start">Your next trip, sorted.</h2>
		<p>Free, and no account needed.</p>
		<a class="cta primary" href="/new">Create a group</a>
	</section>

	<SiteFooter />
</div>

<style>
	.marketing {
		/* thick black outlines and offset shadows, like the logo; dark mode softens both to the app's own lines */
		--edge: var(--ink);
		--surface: var(--bg-2);
		--lift: var(--brand-black);
		--outline: 2px solid var(--edge);
		--gutter: 1.125rem;
		--section-gap: clamp(4rem, 3rem + 4vw, 7rem);
		min-height: 100%;
		padding-bottom: 2rem;
		background: var(--bg);
		color: var(--ink);
		line-height: 1.4;
	}
	:global([data-theme='dark']) .marketing {
		--edge: var(--line);
		--lift: transparent;
	}
	.wrap { width: min(100% - 2 * var(--gutter), 64rem); margin-inline: auto; }

	h1, h2 { margin: 0; font-weight: 700; letter-spacing: -0.03em; text-wrap: balance; }
	p { margin: 0; text-wrap: pretty; }
	strong { font-weight: 700; }
	section > h2 { font-size: clamp(1.6rem, 1.3rem + 1.2vw, 2.25rem); line-height: 1.05; }

	.hero { display: grid; padding-top: clamp(1.25rem, 0.5rem + 3vw, 4rem); }
	h1 { max-width: 12em; font-size: clamp(2.5rem, 1.6rem + 4vw, 4.75rem); line-height: 1; }
	.lede { margin-top: 1rem; max-width: 30rem; color: var(--ink-2); font-size: clamp(1.1rem, 1rem + 0.4vw, 1.3rem); }
	.lede strong { color: var(--ink); }
	.actions { display: grid; gap: 0.65rem; width: min(100%, 30rem); margin-top: 1.6rem; }
	.facts { list-style: none; margin: 2.25rem 0 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 0.65rem; }
	@media (min-width: 56rem) {
		.hero { justify-items: center; text-align: center; }
		.lede { margin-inline: auto; }
		.actions { grid-template-columns: 1fr 1fr; width: 32rem; margin-top: 2rem; }
		.invite, .demo { grid-column: 1 / -1; }
		.invite { text-align: start; }
		.facts { grid-template-columns: repeat(4, 1fr); gap: 0.9rem; width: 100%; margin-top: 2.75rem; text-align: start; }
	}

	.cta {
		display: flex; align-items: center; justify-content: center; gap: 0.5rem; padding: 0.9rem; border: var(--outline); border-radius: 0.9rem; color: var(--ink);
		font: inherit; font-size: 1rem; font-weight: 700; text-align: center; text-decoration: none; cursor: pointer;
	}
	.primary { background: var(--brand-lime); color: var(--brand-black); box-shadow: 0 4px 0 var(--lift); }
	.primary:active { transform: translateY(2px); box-shadow: 0 2px 0 var(--lift); }
	:global([data-theme='dark']) .primary { border-color: var(--brand-lime); }
	.secondary { background: var(--surface); }
	:global([data-theme='dark']) .secondary { background: transparent; border-color: var(--line-2); }
	.secondary[aria-expanded='true'] { box-shadow: inset 0 0 0 1px var(--edge); }
	.cta:focus-visible, .demo:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }
	.invite :global(.card) { border: var(--outline); }
	.demo {
		justify-self: center; margin-top: 0.35rem; padding: 0.35rem 0.5rem; border: 0; background: none; color: var(--ink);
		font: inherit; font-size: 0.95rem; text-decoration: underline; text-underline-offset: 3px; cursor: pointer;
	}
	.demo:disabled { cursor: progress; }

	.facts li { padding: 0.75rem 0.85rem; background: var(--surface); border: var(--outline); border-radius: 0.9rem; }
	.facts strong { display: flex; align-items: center; gap: 0.45rem; font-size: 1.05rem; letter-spacing: -0.015em; }
	.facts span { display: block; margin-top: 0.2rem; font-size: 0.82rem; line-height: 1.3; color: var(--ink-2); }
	@media (min-width: 56rem) {
		.facts li { padding: 1rem 1.1rem; }
		.facts strong { font-size: 1.15rem; }
		.facts span { font-size: 0.9rem; }
	}

	.showcase { display: grid; gap: 1rem; margin-top: clamp(1rem, 0.5rem + 2vw, 1.25rem); }
	@media (min-width: 48rem) { .showcase { grid-template-columns: 1fr 1fr; gap: 1.25rem; } }
	/* screenshots rise from the bottom edge, so neighbours of slightly different heights still line up */
	.tile {
		display: flex; flex-direction: column; overflow: hidden; padding: clamp(1.25rem, 1rem + 1vw, 1.75rem) clamp(1.25rem, 1rem + 1vw, 1.75rem) 0;
		background: var(--surface); border: var(--outline); border-radius: 1.5rem;
	}
	.copy { margin-bottom: 1.5rem; }
	.tile h2 { display: flex; align-items: center; gap: 0.65rem; margin-bottom: 0.5rem; font-size: clamp(1.3rem, 1.15rem + 0.6vw, 1.65rem); line-height: 1.1; }
	.tile p { max-width: 28rem; color: var(--ink-2); font-size: clamp(0.98rem, 0.95rem + 0.15vw, 1.08rem); }
	.shot {
		display: block; align-self: center; width: min(100%, 23rem); height: auto; max-height: 36rem; margin-top: auto;
		object-fit: cover; object-position: top; background: #0a0c0a; border: var(--outline); border-bottom: 0; border-radius: 1.1rem 1.1rem 0 0;
	}
	/* periwinkle, the app icon's background, ties each feature back to the logo */
	.badge {
		display: grid; place-items: center; flex: none; width: 2.25rem; height: 2.25rem; border: 2px solid var(--brand-black); border-radius: 50%;
		background: var(--brand-periwinkle); color: var(--brand-black); box-shadow: 2px 2px 0 var(--lift);
	}
	.tile code {
		padding: 0.05rem 0.35rem; background: var(--bg); border: 1.5px solid var(--edge); border-radius: 0.4rem; color: var(--ink);
		font-family: var(--font-mono); font-size: 0.88em; white-space: nowrap;
	}

	.more { margin-top: var(--section-gap); }
	.more ul { list-style: none; margin: 1.1rem 0 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
	@media (min-width: 40rem) { .more ul { grid-template-columns: repeat(3, 1fr); } }
	@media (min-width: 56rem) { .more ul { grid-template-columns: repeat(5, 1fr); gap: 0.9rem; } }
	.more li {
		display: grid; align-content: start; gap: 0.6rem; padding: 0.9rem 0.95rem 1rem;
		background: var(--surface); border: var(--outline); border-radius: 0.9rem; font-size: 0.92rem; font-weight: 600; line-height: 1.25;
	}

	.open-source {
		--band: var(--brand-black);
		--band-ink: var(--brand-paper);
		--band-inset: #1a1d1a;
		display: grid; gap: 2rem; margin-top: var(--section-gap); padding: clamp(1.5rem, 1rem + 2.5vw, 3rem);
		background: var(--band); color: var(--band-ink); border-radius: 1.5rem;
	}
	:global([data-theme='dark']) .open-source { --band: var(--bg-2); --band-ink: var(--ink); --band-inset: var(--bg); border: var(--outline); }
	@media (min-width: 56rem) { .open-source { grid-template-columns: 1fr 1fr; align-items: center; gap: 3rem; } }
	.eyebrow { color: var(--brand-lime); font-family: var(--font-mono); font-size: 0.75rem; letter-spacing: 0.14em; text-transform: uppercase; }
	.open-source h2 { margin: 0.4rem 0 0.6rem; font-size: clamp(1.9rem, 1.4rem + 2vw, 3rem); line-height: 1; }
	.open-source-copy > p:not(.eyebrow) { max-width: 28rem; color: color-mix(in oklab, var(--band-ink) 78%, transparent); }
	.row-actions { display: flex; flex-wrap: wrap; gap: 0.65rem; margin-top: 1.5rem; }
	.row-actions .cta { flex: 1 1 10rem; }
	.open-source .primary { box-shadow: none; border-color: var(--brand-lime); }
	.open-source .secondary { background: transparent; border-color: color-mix(in oklab, var(--band-ink) 45%, transparent); color: var(--band-ink); }
	.terminal { margin: 0; min-width: 0; padding: 1rem 1.1rem 1.15rem; background: var(--band-inset); border-radius: 1rem; }
	.terminal figcaption {
		margin-bottom: 0.75rem; color: color-mix(in oklab, var(--band-ink) 55%, transparent);
		font-family: var(--font-mono); font-size: 0.72rem; letter-spacing: 0.12em; text-transform: uppercase;
	}
	.terminal pre { margin: 0; overflow-x: auto; font-family: var(--font-mono); font-size: clamp(0.78rem, 0.74rem + 0.2vw, 0.9rem); line-height: 1.65; }
	.prompt { color: var(--brand-lime); }

	.faq { display: grid; gap: 1.25rem; margin-top: var(--section-gap); }
	@media (min-width: 56rem) {
		.faq { grid-template-columns: 1fr 2fr; grid-template-rows: auto 1fr; column-gap: 3rem; align-items: start; }
		.faq-list { grid-column: 2; grid-row: 1 / span 2; }
	}
	.faq-list { display: grid; gap: 0.5rem; }
	.faq details { background: var(--surface); border: var(--outline); border-radius: 0.9rem; }
	.faq summary {
		list-style: none; display: flex; justify-content: space-between; gap: 1rem; padding: 0.95rem 1.1rem; cursor: pointer; font-weight: 600;
	}
	.faq summary::-webkit-details-marker { display: none; }
	.faq summary::after { content: '+'; flex: none; font-weight: 700; }
	.faq details[open] summary::after { content: '−'; }
	.faq summary:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; border-radius: 0.8rem; }
	.faq details p { padding: 0 1.1rem 1rem; color: var(--ink-2); }

	.compare { display: grid; gap: 0.5rem; margin-top: 1.5rem; }
	@media (min-width: 56rem) { .compare { margin-top: 0; } }
	.compare h3 { margin: 0 0 0.25rem; font-size: 1.05rem; font-weight: 600; color: var(--ink-2); }
	.compare a {
		display: flex; justify-content: space-between; gap: 1rem; padding: 0.95rem 1.1rem; background: var(--surface); border: var(--outline);
		border-radius: 0.9rem; color: var(--ink); font-weight: 600; text-decoration: none;
	}
	.compare a:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
	.tile-demo { width: 100%; margin-top: 1.25rem; }
	@media (min-width: 48rem) { .tile-demo { width: 14rem; } }
	.tile-demo:disabled { cursor: progress; }

	.closing { display: grid; justify-items: center; gap: 0.5rem; margin-top: var(--section-gap); text-align: center; }
	.closing h2 { font-size: clamp(2rem, 1.4rem + 2.5vw, 3.5rem); }
	.closing p { color: var(--ink-2); }
	.closing .cta { width: min(100%, 20rem); margin-top: 0.75rem; }
</style>
