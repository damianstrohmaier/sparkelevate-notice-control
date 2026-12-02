/**
 * Preview of a stored notice, rendered exactly as it stood in the
 * backend, on admin gray. The markup was sanitized server-side with
 * wp_kses() before storage.
 */

/**
 * Notice preview.
 *
 * @param {Object} props       Props.
 * @param {Object} props.entry Snooze entry.
 */
export function NoticePreview( { entry } ) {
	if ( ! entry.html ) {
		return (
			<p className="nc-m-0 nc-bg-white nc-px-3 nc-py-2.5 nc-text-[12.5px] nc-leading-[19px] nc-text-zinc-600">
				{ entry.excerpt }
			</p>
		);
	}

	// Sanitized server-side via wp_kses() with a tight allow-list.
	return <div dangerouslySetInnerHTML={ { __html: entry.html } } />;
}
