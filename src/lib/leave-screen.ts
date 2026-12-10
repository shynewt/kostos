import { afterNavigate, beforeNavigate, goto, replaceState } from '$app/navigation';
import { page } from '$app/state';

/** Returns a function that leaves a finished screen (a saved form, a deleted expense) for the
 *  screen before it. Reached from inside the app, that means going back, so the phone's back
 *  button afterwards doesn't land on a second copy of the previous screen or on the finished one.
 *  Opened directly there's nothing behind it, so `fallback` replaces it instead.
 *  Call it while the page component initialises. */
export function leaveScreen(): (fallback: string) => Promise<void> {
	let onLeaving: ((complete: Promise<void>) => void) | undefined;

	afterNavigate(({ type }) => {
		// kept on the history entry: a screen that comes back by popstate, say from its own edit
		// form, can't otherwise tell whether it was first opened from the app or directly
		if ((type === 'link' || type === 'goto') && page.state.cameFromApp === undefined) {
			replaceState('', { ...page.state, cameFromApp: true });
		}
	});
	beforeNavigate(({ complete }) => onLeaving?.(complete));

	return (fallback) => {
		if (!page.state.cameFromApp) return goto(fallback, { replaceState: true, state: { cameFromApp: false } });
		// resolve once the previous screen is showing, like goto does, so a form stays
		// disabled until then and a second tap can't save twice
		return new Promise((resolve) => {
			onLeaving = (complete) => {
				onLeaving = undefined;
				complete.then(resolve, resolve);
			};
			history.back();
		});
	};
}
