/**
 * A snoozed notice as a card in the dashboard grid.
 */
import { __, _n, sprintf } from '@wordpress/i18n';

import { IconButton, scopeIsEmpty, scopeSentence, scopeSummary, scopeWarns } from '../shared/components';
import { formatDateIn } from '../shared/dates';
import {
	IconAlertTriangle,
	IconBellOff,
	IconCalendarEvent,
	IconClock,
	IconInfinity,
	IconPencil,
	IconRotate,
	IconUser,
	IconUserCheck,
	IconUsersGroup,
	IconWorld,
} from '../shared/icons';

/**
 * Remaining-time pill: yellow when the notice reappears within a week.
 *
 * @param {Object}      props          Props.
 * @param {number|null} props.restDays Remaining days, null = permanent.
 */
export function RestPill( { restDays } ) {
	if ( null === restDays ) {
		return (
			<span className="nc-flex nc-shrink-0 nc-items-center nc-gap-1 nc-rounded-full nc-border nc-border-solid nc-border-line nc-bg-surfaceInfo nc-px-2 nc-py-0.5 nc-text-[11px] nc-font-semibold nc-text-zinc-500">
				<IconInfinity size={ 12 } />
				{ __( 'Permanent', 'sparkelevate-notice-control' ) }
			</span>
		);
	}

	const soon = restDays <= 7;
	// Anyone stretching a snooze past 300 days is having fun with the
	// limits rather than managing notices — so the pill plays along.
	const absurd = restDays >= 300;

	return (
		<span
			className={ `wp-exclude-emoji nc-flex nc-shrink-0 nc-items-center nc-gap-1 nc-rounded-full nc-border nc-border-solid nc-px-2 nc-py-0.5 nc-text-[11px] nc-font-semibold nc-tabular-nums ${
				soon
					? 'nc-border-kobalt nc-bg-kobaltSoft nc-text-kobalt'
					: 'nc-border-kobaltLine nc-bg-kobaltSoft nc-text-kobaltInk'
			}` }
			title={
				absurd
					? sprintf(
						/* translators: %d: number of days. */
						_n( '%d day', '%d days', restDays, 'sparkelevate-notice-control' ),
						restDays
					)
					: undefined
			}
		>
			<IconClock size={ 12 } />
			{ absurd
				? __( '😝 days', 'sparkelevate-notice-control' )
				: sprintf(
					/* translators: %d: number of days. */
					_n( '%d day', '%d days', restDays, 'sparkelevate-notice-control' ),
					restDays
				) }
		</span>
	);
}

/**
 * Picks the footer icon for a scope.
 *
 * @param {Object} scope         Scope object.
 * @param {number} currentUserId Acting user's ID.
 * @return {*} Icon component.
 */
function scopeIcon( scope, currentUserId ) {
	if ( scope.global ) {
		return IconWorld;
	}

	if ( scopeIsEmpty( scope ) ) {
		return IconAlertTriangle;
	}

	if ( scope.roles.length ) {
		return IconUsersGroup;
	}

	if ( scope.users.some( ( user ) => user.id !== currentUserId ) ) {
		return IconUserCheck;
	}

	return IconUser;
}

/**
 * The card.
 *
 * @param {Object}   props               Props.
 * @param {Object}   props.entry         Snooze entry.
 * @param {number}   props.index         Position, for the entrance delay.
 * @param {boolean}  props.leaving       Whether the exit animation runs.
 * @param {number}   props.currentUserId Acting user's ID.
 * @param {Array}    props.roles         Available roles.
 * @param {Function} props.onEdit        Edit handler.
 * @param {Function} props.onRestore     Restore handler.
 */
export function SnoozeCard( { entry, index, leaving, currentUserId, roles, onEdit, onRestore } ) {
	const warns = scopeWarns( entry.scope );
	const Icon = scopeIcon( entry.scope, currentUserId );

	return (
		<article
			role="button"
			tabIndex={ 0 }
			aria-label={ sprintf(
				/* translators: %s: source name of the notice. */
				__( 'View and edit the notice from %s', 'sparkelevate-notice-control' ),
				entry.name
			) }
			onClick={ onEdit }
			onKeyDown={ ( event ) => {
				if ( 'Enter' === event.key || ' ' === event.key ) {
					event.preventDefault();
					onEdit();
				}
			} }
			style={ { animationDelay: `${ Math.min( index * 40, 240 ) }ms` } }
			className={ `nc-anim-card-in nc-group nc-flex nc-h-full nc-cursor-pointer nc-flex-col nc-rounded-lg nc-border nc-border-solid nc-border-line nc-bg-white nc-shadow-[0_1px_2px_rgba(17,24,39,0.04)] nc-transition nc-duration-200 hover:nc--translate-y-0.5 hover:nc-border-kobaltLine hover:nc-shadow-[0_6px_20px_rgba(17,24,39,0.08)] focus:nc-outline-none focus-visible:nc-ring-2 focus-visible:nc-ring-kobalt focus-visible:nc-ring-offset-2 ${
				leaving ? 'nc-scale-[.97] nc-opacity-0' : ''
			}` }
		>
			<div className="nc-flex-1 nc-p-3.5">
				<div className="nc-flex nc-items-start nc-gap-2.5">
					<span className="nc-flex nc-h-7 nc-w-7 nc-shrink-0 nc-items-center nc-justify-center nc-rounded-md nc-bg-kobaltSoft nc-text-kobalt">
						<IconBellOff size={ 15 } />
					</span>
					<div className="nc-min-w-0 nc-flex-1">
						<h3 className="nc-m-0 nc-truncate nc-text-[13px] nc-font-semibold nc-leading-[17px] nc-tracking-tight nc-text-ink">
							{ entry.name }
						</h3>
						<p className="nc-m-0 nc-truncate nc-text-[11px] nc-leading-[15px] nc-text-zinc-400" title={ entry.source }>
							{ entry.source }
						</p>
					</div>
					<RestPill restDays={ entry.restDays } />
				</div>

				<p className="nc-clamp-2 nc-mb-0 nc-mt-2.5 nc-min-h-[32px] nc-text-[12px] nc-leading-4 nc-text-zinc-500">
					{ entry.excerpt }
				</p>
			</div>

			{ /* Footer: everything as icon plus short value, no button labels. */ }
			<div className="nc-flex nc-items-center nc-justify-between nc-gap-2 nc-border-0 nc-border-t nc-border-solid nc-border-line nc-px-3 nc-py-1.5">
				<div className="nc-flex nc-min-w-0 nc-items-center nc-gap-3">
					{ /* Only show a date when there is one — for "permanent" the pill says it. */ }
					{ null !== entry.restDays && (
						<span
							className="nc-flex nc-min-w-0 nc-items-center nc-gap-1.5 nc-text-[11px] nc-tabular-nums nc-text-zinc-400"
							title={ sprintf(
								/* translators: %s: formatted date. */
								__( 'Reappears on %s', 'sparkelevate-notice-control' ),
								formatDateIn( entry.restDays )
							) }
						>
							<IconCalendarEvent size={ 13 } className="nc-shrink-0" />
							<span className="nc-truncate">{ formatDateIn( entry.restDays ).slice( 0, 6 ) }</span>
						</span>
					) }
					<span
						className={ `nc-flex nc-min-w-0 nc-items-center nc-gap-1.5 nc-text-[11px] nc-font-medium ${
							warns ? 'nc-text-kobalt' : 'nc-text-zinc-500'
						}` }
						title={ sprintf(
							/* translators: %s: list of users and roles. */
							__( 'Hidden for: %s', 'sparkelevate-notice-control' ),
							scopeSentence( entry.scope, currentUserId, roles )
						) }
					>
						<Icon size={ 13 } className="nc-shrink-0 nc-text-kobalt" />
						<span className="nc-truncate">{ scopeSummary( entry.scope, currentUserId ) }</span>
					</span>
				</div>
				<div className="nc-flex nc-shrink-0 nc-items-center nc-gap-0.5">
					<IconButton
						icon={ IconPencil }
						title={ __( 'Edit', 'sparkelevate-notice-control' ) }
						onClick={ ( event ) => {
							event.stopPropagation();
							onEdit();
						} }
					/>
					<IconButton
						icon={ IconRotate }
						title={ __( 'Show again', 'sparkelevate-notice-control' ) }
						onClick={ ( event ) => {
							event.stopPropagation();
							onRestore();
						} }
					/>
				</div>
			</div>
		</article>
	);
}
