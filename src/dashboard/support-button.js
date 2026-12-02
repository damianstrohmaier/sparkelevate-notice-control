/**
 * Help & support: a floating button, only on the plugin's own page,
 * never as a notice. Review and donation links live here because the
 * user actively opens this panel — nothing is pushed at them.
 */
import { createInterpolateElement, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { useEscape, useOutsideClick } from '../shared/components';
import { IconBook, IconBug, IconExternalLink, IconHelp, IconMessages, IconStar, IconStarFilled, IconX } from '../shared/icons';

const DOCS_URL = 'https://wordpress.org/plugins/sparkelevate-notice-control/#faq';
const SUPPORT_URL = 'https://wordpress.org/support/plugin/sparkelevate-notice-control/';
const REVIEW_URL = 'https://wordpress.org/support/plugin/sparkelevate-notice-control/reviews/#new-post';
const COFFEE_URL = 'https://buymeacoffee.com/damianstrohmaier';

/**
 * The floating support button with its panel.
 *
 * The open state lives in the app so the button in the page header can
 * open the same panel — useful when the floating button is scrolled out
 * of sight.
 *
 * @param {Object}   props              Props.
 * @param {string}   props.version      Plugin version.
 * @param {boolean}  props.open         Whether the panel is open.
 * @param {Function} props.onOpenChange Open state handler.
 */
export function SupportButton( { version, open, onOpenChange } ) {
	const ref = useRef( null );
	const [ stars, setStars ] = useState( 0 );
	useOutsideClick( ref, open, () => onOpenChange( false ) );
	useEscape( () => onOpenChange( false ) );

	const entry = ( Icon, title, hint, url ) => (
		<a
			href={ url }
			target="_blank"
			rel="noopener noreferrer"
			onClick={ () => onOpenChange( false ) }
			className="nc-flex nc-items-start nc-gap-3 nc-rounded-md nc-px-3 nc-py-2.5 nc-no-underline nc-transition hover:nc-bg-kobaltSoft"
		>
			<Icon size={ 16 } className="nc-mt-0.5 nc-shrink-0 nc-text-zinc-400" />
			{ /* flex-1: without it the text only takes its own width and the
			     link icon shifts position depending on text length. */ }
			<span className="nc-min-w-0 nc-flex-1">
				<span className="nc-block nc-text-[13px] nc-font-medium nc-leading-[18px] nc-text-ink">{ title }</span>
				<span className="nc-mt-0.5 nc-block nc-text-[11.5px] nc-leading-4 nc-text-zinc-500">{ hint }</span>
			</span>
			<IconExternalLink size={ 14 } className="nc-mt-0.5 nc-shrink-0 nc-text-zinc-300" />
		</a>
	);

	return (
		<div ref={ ref } className="nc-fixed nc-bottom-5 nc-right-5 nc-z-[9999] nc-flex nc-flex-col nc-items-end nc-font-sans wp-exclude-emoji">
			{ open && (
				<div className="nc-anim-pop-in nc-mb-2 nc-w-[320px] nc-overflow-hidden nc-rounded-xl nc-border nc-border-solid nc-border-line nc-bg-white nc-shadow-[0_16px_44px_rgba(17,24,39,0.18)]">
					<div className="nc-border-0 nc-border-b nc-border-solid nc-border-line nc-px-4 nc-py-3">
						<p className="nc-m-0 nc-text-[13px] nc-font-semibold nc-tracking-tight nc-text-ink">
							{ __( 'Help & support', 'sparkelevate-notice-control' ) }
						</p>
						<p className="nc-m-0 nc-mt-0.5 nc-text-[11.5px] nc-leading-4 nc-text-zinc-500">
							SparkElevate Notice Control { version }
						</p>
					</div>

					<div className="nc-p-1.5">
						{ entry(
							IconBook,
							__( 'Frequently asked questions', 'sparkelevate-notice-control' ),
							__( 'The questions that come up most, answered briefly.', 'sparkelevate-notice-control' ),
							DOCS_URL
						) }
						{ entry(
							IconMessages,
							__( 'Support forum', 'sparkelevate-notice-control' ),
							__( 'Help with questions. We usually reply within 24 hours.', 'sparkelevate-notice-control' ),
							SUPPORT_URL
						) }
						{ entry(
							IconBug,
							__( 'Report a bug', 'sparkelevate-notice-control' ),
							__( 'Something not working right? Let us know.', 'sparkelevate-notice-control' ),
							SUPPORT_URL
						) }
					</div>

					<div className="nc-border-0 nc-border-t nc-border-solid nc-border-line nc-bg-surface nc-px-4 nc-py-3">
						<p className="nc-m-0 nc-text-[12px] nc-font-medium nc-text-ink">
							{ __( 'Enjoying Notice Control? Rate the plugin.', 'sparkelevate-notice-control' ) }
						</p>
						<div className="nc-mt-1.5 nc-flex nc-items-center nc-gap-2">
							<span className="nc-flex nc-items-center nc-gap-0.5">
								{ [ 1, 2, 3, 4, 5 ].map( ( n ) => {
									const StarIcon = n <= stars ? IconStarFilled : IconStar;

									return (
										<a
											key={ n }
											href={ REVIEW_URL }
											target="_blank"
											rel="noopener noreferrer"
											aria-label={ sprintf(
												/* translators: %d: number of stars. */
												__( '%d out of 5 stars', 'sparkelevate-notice-control' ),
												n
											) }
											onMouseEnter={ () => setStars( n ) }
											onMouseLeave={ () => setStars( 0 ) }
											onClick={ () => onOpenChange( false ) }
											className={ `nc-transition ${
												n <= stars ? 'nc-text-[#dba617]' : 'nc-text-zinc-300 hover:nc-text-[#dba617]'
											}` }
										>
											<StarIcon size={ 17 } />
										</a>
									);
								} ) }
							</span>
							<span className="nc-text-[11.5px] nc-text-zinc-500">
								{ __( 'on WordPress.org', 'sparkelevate-notice-control' ) }
							</span>
						</div>

						{ /* A quiet sentence rather than a branded button: the
						     buymeacoffee.com widget would have to be loaded from
						     their servers, which plugins on WordPress.org may not
						     do. */ }
						<p className="wp-exclude-emoji nc-mb-0 nc-mt-2.5 nc-text-[11.5px] nc-leading-4 nc-text-zinc-500">
							{ __( 'Want to support me?', 'sparkelevate-notice-control' ) }{ ' ' }
							{ createInterpolateElement(
								__( '☕ Buy me a coffee at <link>buymeacoffee.com</link>.', 'sparkelevate-notice-control' ),
								{
									link: (
										// eslint-disable-next-line jsx-a11y/anchor-has-content
										<a
											href={ COFFEE_URL }
											target="_blank"
											rel="noopener noreferrer"
											onClick={ () => onOpenChange( false ) }
											className="nc-font-medium nc-text-kobalt hover:nc-text-kobaltHover"
										/>
									),
								}
							) }
						</p>
					</div>
				</div>
			) }

			<button
				type="button"
				aria-expanded={ open }
				aria-label={ __( 'Help and support', 'sparkelevate-notice-control' ) }
				title={ __( 'Help & support', 'sparkelevate-notice-control' ) }
				onClick={ () => onOpenChange( ! open ) }
				className={ `nc-flex nc-h-11 nc-w-11 nc-cursor-pointer nc-items-center nc-justify-center nc-rounded-full nc-border-0 nc-text-white nc-shadow-[0_6px_20px_rgba(17,24,39,0.22)] nc-transition ${
					open ? 'nc-bg-kobaltHover' : 'nc-bg-kobalt hover:nc-bg-kobaltHover'
				}` }
			>
				{ open ? <IconX size={ 20 } /> : <IconHelp size={ 20 } /> }
			</button>
		</div>
	);
}
