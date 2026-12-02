/**
 * The snooze control attached to a native admin notice: toggle button,
 * menu with the four durations, and the embedded calendar level.
 */
import { createInterpolateElement, useCallback, useRef, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { Calendar } from '../shared/calendar';
import { IconButton, useEscape, useOutsideClick } from '../shared/components';
import { daysUntil, formatDateIn } from '../shared/dates';
import {
	IconArrowBackUp,
	IconCalendarEvent,
	IconChevronLeft,
	IconClock,
	IconClockPause,
	IconEyeOff,
	IconLock,
} from '../shared/icons';

/**
 * One entry of the snooze menu.
 *
 * @param {Object}   props             Props.
 * @param {*}        props.icon        Icon component.
 * @param {string}   props.title       Entry title.
 * @param {string}   props.description Optional second line.
 * @param {boolean}  props.cancel      Whether this is the cancel entry.
 * @param {Function} props.onClick     Click handler.
 */
function MenuItem( { icon: Icon, title, description, cancel, onClick } ) {
	return (
		<button
			type="button"
			role="menuitem"
			onClick={ onClick }
			className="nc-flex nc-w-full nc-cursor-pointer nc-items-start nc-gap-3 nc-rounded-md nc-border-0 nc-bg-transparent nc-px-3 nc-py-2.5 nc-text-left nc-transition hover:nc-bg-kobaltSoft"
		>
			<span className="nc-mt-0.5 nc-shrink-0 nc-text-zinc-400">
				<Icon size={ 16 } />
			</span>
			<span className="nc-min-w-0">
				<span
					className={ `nc-block nc-text-[13px] nc-leading-[18px] ${
						cancel ? 'nc-text-zinc-600' : 'nc-font-medium nc-text-ink'
					}` }
				>
					{ title }
				</span>
				{ description && (
					<span className="nc-mt-0.5 nc-block nc-text-[12px] nc-leading-4 nc-text-zinc-500">
						{ description }
					</span>
				) }
			</span>
		</button>
	);
}

/**
 * Badge shown instead of a control on protected notices.
 */
export function ProtectedBadge() {
	return (
		<span
			title={ __( 'Core and security notices are protected and cannot be hidden.', 'sparkelevate-notice-control' ) }
			className="nc-protected-badge nc-flex nc-items-center nc-gap-1.5 nc-rounded-md nc-bg-surfaceInfo nc-px-2 nc-py-0.5 nc-text-[11px] nc-font-medium nc-text-zinc-500 nc-font-sans"
		>
			<IconLock size={ 13 } />
			{ __( 'Protected', 'sparkelevate-notice-control' ) }
		</span>
	);
}

/**
 * The full control: toggle button plus menu.
 *
 * @param {Object}   props               Props.
 * @param {boolean}  props.globalDefault Whether new snoozes apply site-wide.
 * @param {string}   props.settingsUrl   Link target of the settings page.
 * @param {Function} props.onSnooze      Handler receiving days (null = permanent).
 * @param {Function} props.onOpenChange  Notifies the host about open state.
 */
export function SnoozeControl( { globalDefault, settingsUrl, onSnooze, onOpenChange } ) {
	const ref = useRef( null );
	const [ open, setOpenState ] = useState( false );
	// Second level of the same menu: the list gives way to the calendar
	// instead of opening another overlay above the overlay.
	const [ calendar, setCalendar ] = useState( false );

	const setOpen = useCallback(
		( value ) => {
			setOpenState( value );
			onOpenChange( value );

			if ( ! value ) {
				setCalendar( false );
			}
		},
		[ onOpenChange ]
	);

	const close = useCallback( () => setOpen( false ), [ setOpen ] );
	useOutsideClick( ref, open, close );
	useEscape( close );

	const choose = ( days ) => {
		close();
		onSnooze( days );
	};

	return (
		<div ref={ ref } className="nc-font-sans wp-exclude-emoji">
			<button
				type="button"
				aria-haspopup="menu"
				aria-expanded={ open }
				title={ __( 'Hide this notice', 'sparkelevate-notice-control' ) }
				aria-label={ __( 'Hide this notice', 'sparkelevate-notice-control' ) }
				onClick={ () => setOpen( ! open ) }
				className="nc-snooze-toggle"
			>
				{ /* The circle sits inside the button so the button itself can
				     keep the same box as WordPress' dismiss button — that is
				     what puts both icons on one line. */ }
				<span
					className={ `nc-flex nc-h-7 nc-w-7 nc-items-center nc-justify-center nc-rounded-full nc-text-white nc-transition ${
						open ? 'nc-bg-kobaltHover' : 'nc-bg-kobalt'
					}` }
				>
					{ /* Tabler already draws at stroke 2; at 16 px on a filled
					     circle that still reads thin, hence the heavier line. */ }
					<IconClockPause size={ 16 } stroke={ 2.5 } />
				</span>
			</button>

			{ open && (
				<div
					role="menu"
					className="nc-anim-pop-in nc-absolute nc-right-0 nc-top-[34px] nc-z-30 nc-w-[318px] nc-rounded-lg nc-border nc-border-solid nc-border-line nc-bg-white nc-p-1.5 nc-shadow-[0_10px_30px_rgba(17,24,39,0.16)]"
				>
					{ calendar ? (
						<>
							<div className="nc-flex nc-items-center nc-gap-1 nc-px-1 nc-pb-1.5 nc-pt-0.5">
								<IconButton
									icon={ IconChevronLeft }
									title={ __( 'Back to the options', 'sparkelevate-notice-control' ) }
									onClick={ () => setCalendar( false ) }
								/>
								<span className="nc-text-[13px] nc-font-medium nc-text-ink">
									{ __( 'Until which day?', 'sparkelevate-notice-control' ) }
								</span>
							</div>
							<Calendar embedded value={ null } onSelect={ ( date ) => choose( daysUntil( date ) ) } />
						</>
					) : (
						<>
							<MenuItem
								icon={ IconClock }
								title={ __( 'Hide for 7 days', 'sparkelevate-notice-control' ) }
								description={ sprintf(
									/* translators: %s: formatted date. */
									__( 'Reappears on %s', 'sparkelevate-notice-control' ),
									formatDateIn( 7 )
								) }
								onClick={ () => choose( 7 ) }
							/>
							<MenuItem
								icon={ IconClock }
								title={ __( 'Hide for 30 days', 'sparkelevate-notice-control' ) }
								description={ sprintf(
									/* translators: %s: formatted date. */
									__( 'Reappears on %s', 'sparkelevate-notice-control' ),
									formatDateIn( 30 )
								) }
								onClick={ () => choose( 30 ) }
							/>
							<MenuItem
								icon={ IconCalendarEvent }
								title={ __( 'Hide until a date', 'sparkelevate-notice-control' ) }
								description={ __( 'Choose an end date in the calendar', 'sparkelevate-notice-control' ) }
								onClick={ () => setCalendar( true ) }
							/>
							<MenuItem
								icon={ IconEyeOff }
								title={ __( 'Hide permanently', 'sparkelevate-notice-control' ) }
								description={ __( 'Stays hidden permanently', 'sparkelevate-notice-control' ) }
								onClick={ () => choose( null ) }
							/>
							<div className="nc-my-1.5 nc-h-px nc-bg-line" />
							<MenuItem icon={ IconArrowBackUp } title={ __( 'Cancel', 'sparkelevate-notice-control' ) } cancel onClick={ close } />
						</>
					) }
					<p className="nc-mx-1.5 nc-mt-1.5 nc-border-0 nc-border-t nc-border-solid nc-border-line nc-px-1.5 nc-pb-1 nc-pt-2 nc-text-[12px] nc-leading-4 nc-text-zinc-500">
						{ createInterpolateElement(
							globalDefault
								? __( 'Applies to <strong>all users</strong> · <link>Settings</link>', 'sparkelevate-notice-control' )
								: __( 'Applies <strong>only to you</strong> · <link>Settings</link>', 'sparkelevate-notice-control' ),
							{
								strong: <strong className="nc-font-semibold nc-text-kobalt" />,
								// eslint-disable-next-line jsx-a11y/anchor-has-content
								link: <a href={ settingsUrl } className="nc-font-medium nc-text-kobalt hover:nc-text-kobaltHover" />,
							}
						) }
					</p>
				</div>
			) }
		</div>
	);
}

/**
 * Toast text for a fresh snooze.
 *
 * @param {number|null} days Duration in days, null = permanent.
 * @return {string} Toast text.
 */
export function snoozeToastText( days ) {
	if ( null === days ) {
		return __( 'Notice hidden permanently.', 'sparkelevate-notice-control' );
	}

	return sprintf(
		/* translators: %d: number of days. */
		_n(
			'Notice hidden — it reappears in %d day.',
			'Notice hidden — it reappears in %d days.',
			days,
			'sparkelevate-notice-control'
		),
		days
	);
}
