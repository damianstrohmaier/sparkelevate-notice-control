/**
 * The edit dialog: original notice preview, duration, and scope.
 */
import { useEffect, useRef, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { Calendar } from '../shared/calendar';
import {
	Button,
	FieldLabel,
	Toggle,
	scopeIsEmpty,
	scrollIntoBox,
	useEscape,
	useOutsideClick,
} from '../shared/components';
import { dateIn, daysUntil, formatDateIn } from '../shared/dates';
import {
	IconAlertTriangle,
	IconCalendarEvent,
	IconCheck,
	IconCircleCheckFilled,
	IconRotate,
	IconUser,
	IconUserCheck,
	IconUsersGroup,
	IconWorld,
	IconX,
} from '../shared/icons';
import { NoticePreview } from './notice-preview';
import { AssignBlock, RoleList, UserSearch } from './scope-blocks';

/**
 * Close icon in the dialog header.
 *
 * @param {Object}   props         Props.
 * @param {Function} props.onClick Click handler.
 */
function CloseIcon( { onClick } ) {
	return (
		<button
			type="button"
			onClick={ onClick }
			aria-label={ __( 'Close', 'sparkelevate-notice-control' ) }
			className="nc-shrink-0 nc-cursor-pointer nc-rounded-md nc-border-0 nc-bg-transparent nc-p-1 nc-text-zinc-400 nc-transition hover:nc-text-ink"
		>
			<IconX size={ 18 } />
		</button>
	);
}

/**
 * The edit modal.
 *
 * @param {Object}   props             Props.
 * @param {Object}   props.entry       Entry being edited.
 * @param {Object}   props.currentUser Acting user ({id, name, isAdmin}).
 * @param {string}   props.userRole    Role label of the acting user.
 * @param {Array}    props.roles       Available roles.
 * @param {Function} props.onClose     Close without saving.
 * @param {Function} props.onSave      Save handler receiving the payload.
 * @param {Function} props.onRestore   Restore handler.
 */
export function EditModal( { entry, currentUser, userRole, roles, onClose, onSave, onRestore } ) {
	// Working copy — "Cancel" really discards the changes.
	const [ draft, setDraft ] = useState( {
		restDays: entry.restDays,
		days: entry.days,
		global: entry.scope.global,
		self: entry.scope.users.some( ( user ) => user.id === currentUser.id ),
		roles: [ ...entry.scope.roles ],
		users: entry.scope.users.filter( ( user ) => user.id !== currentUser.id ),
		durationChanged: false,
	} );
	const [ open, setOpen ] = useState( draft.users.length ? 'users' : draft.roles.length ? 'roles' : null );
	const [ calendar, setCalendar ] = useState( false );
	// Everything except the two presets counts as a freely chosen date.
	const customDate = null !== draft.restDays && 7 !== draft.days && 30 !== draft.days;

	// The calendar floats above the form and behaves like a menu: a click
	// beside it and Escape close it first, not the whole dialog.
	const calendarRef = useRef( null );
	useOutsideClick( calendarRef, calendar, () => setCalendar( false ) );
	useEscape( () => {
		if ( calendar ) {
			setCalendar( false );
		} else {
			onClose();
		}
	} );

	// The dialog body scrolls and the calendar pokes out at the bottom,
	// so bring it fully into view when it opens.
	const floatRef = useRef( null );

	useEffect( () => {
		if ( calendar ) {
			scrollIntoBox( floatRef.current, 8 );
		}
	}, [ calendar ] );

	const setDuration = ( days ) =>
		setDraft( ( current ) => ( { ...current, days, restDays: days, durationChanged: true } ) );

	const toggleList = ( field, id ) =>
		setDraft( ( current ) => ( {
			...current,
			[ field ]: current[ field ].includes( id )
				? current[ field ].filter( ( item ) => item !== id )
				: [ ...current[ field ], id ],
		} ) );

	const draftScope = {
		global: draft.global,
		roles: draft.roles,
		users: [ ...( draft.self ? [ { id: currentUser.id, name: currentUser.name } ] : [] ), ...draft.users ],
	};
	const empty = ! currentUser.isAdmin ? false : scopeIsEmpty( draftScope );

	const save = () =>
		onSave( {
			...( draft.durationChanged ? { days: draft.restDays } : {} ),
			...( currentUser.isAdmin
				? {
					scope: {
						global: draftScope.global,
						roles: draftScope.roles,
						users: draftScope.users.map( ( user ) => user.id ),
					},
				}
				: {} ),
		} );

	const durationButton = ( label, value ) => {
		const active =
			null === value ? null === draft.restDays : value === draft.days && null !== draft.restDays;

		return (
			<button
				key={ label }
				type="button"
				onClick={ () => {
					setDuration( value );
					setCalendar( false );
				} }
				className={ `nc-cursor-pointer nc-rounded-md nc-border-0 nc-px-3.5 nc-py-1.5 nc-text-[12.5px] nc-font-medium nc-transition ${
					active ? 'nc-bg-kobalt nc-text-white' : 'nc-bg-transparent nc-text-zinc-500 hover:nc-text-kobalt'
				}` }
			>
				{ label }
			</button>
		);
	};

	return (
		<div
			className="nc-anim-fade-in nc-fixed nc-inset-0 nc-z-[99999] nc-flex nc-items-center nc-justify-center nc-bg-ink/40 nc-p-4 nc-font-sans wp-exclude-emoji"
			onClick={ onClose }
			role="presentation"
		>
			<div
				role="dialog"
				aria-modal="true"
				aria-label={ sprintf(
					/* translators: %s: source name of the notice. */
					__( 'Edit %s', 'sparkelevate-notice-control' ),
					entry.name
				) }
				className="nc-flex nc-max-h-[86vh] nc-w-full nc-max-w-[640px] nc-flex-col nc-overflow-hidden nc-rounded-2xl nc-border nc-border-solid nc-border-line nc-bg-white nc-shadow-[0_24px_70px_rgba(17,24,39,0.28)]"
				onClick={ ( event ) => event.stopPropagation() }
			>
				<div className="nc-flex nc-shrink-0 nc-items-start nc-justify-between nc-gap-4 nc-border-0 nc-border-b nc-border-solid nc-border-line nc-px-6 nc-py-4">
					<div className="nc-min-w-0">
						<h2 className="nc-m-0 nc-truncate nc-text-[16px] nc-font-semibold nc-tracking-tight nc-text-ink">
							{ entry.name }
						</h2>
						<p className="nc-m-0 nc-mt-0.5 nc-truncate nc-text-[12px] nc-text-zinc-500">{ entry.source }</p>
					</div>
					<CloseIcon onClick={ onClose } />
				</div>

				{ /* Bottom padding instead of even padding: without run-out at the
				     end the content cannot scroll far enough. */ }
				<div className="nc-scrollbox nc-flex-1 nc-overflow-y-auto nc-px-6 nc-pb-10 nc-pt-5">
					<section>
						<FieldLabel>{ __( 'Hidden notice', 'sparkelevate-notice-control' ) }</FieldLabel>
						{ /* Same rendering as in the backend — on admin gray, to make
						     clear this is the original notice, not just its text. */ }
						<div className="nc-preview-frame nc-mt-2 nc-rounded-lg nc-border nc-border-solid nc-border-line nc-p-3">
							<NoticePreview entry={ entry } />
						</div>
					</section>

					<section className="nc-mt-6">
						<FieldLabel>{ __( 'Snooze duration', 'sparkelevate-notice-control' ) }</FieldLabel>
						<div ref={ calendarRef } className="nc-relative nc-mt-2 nc-inline-block">
							<div className="nc-inline-flex nc-flex-wrap nc-gap-0.5 nc-rounded-lg nc-border nc-border-solid nc-border-line nc-bg-white nc-p-1">
								{ durationButton( __( '7 days', 'sparkelevate-notice-control' ), 7 ) }
								{ durationButton( __( '30 days', 'sparkelevate-notice-control' ), 30 ) }
								{ durationButton( __( 'Permanent', 'sparkelevate-notice-control' ), null ) }
								{ /* Fourth option: a free end date. Opens the calendar but
								     stays the same setting as the three presets. */ }
								<button
									type="button"
									aria-expanded={ calendar }
									onClick={ () => setCalendar( ( current ) => ! current ) }
									className={ `nc-flex nc-cursor-pointer nc-items-center nc-gap-1.5 nc-rounded-md nc-border-0 nc-px-3.5 nc-py-1.5 nc-text-[12.5px] nc-font-medium nc-tabular-nums nc-transition ${
										customDate
											? 'nc-bg-kobalt nc-text-white'
											: 'nc-bg-transparent nc-text-zinc-500 hover:nc-text-kobalt'
									}` }
								>
									<IconCalendarEvent size={ 15 } />
									{ customDate ? formatDateIn( draft.restDays ) : __( 'Pick a date', 'sparkelevate-notice-control' ) }
								</button>
							</div>

							{ /* Floats above the form instead of pushing it down —
							     otherwise half the dialog jumps when it opens. */ }
							{ calendar && (
								<div ref={ floatRef } className="nc-anim-pop-in nc-absolute nc-left-0 nc-top-full nc-z-30 nc-mt-2 nc-w-[312px] nc-pb-6">
									<div className="nc-rounded-xl nc-shadow-[0_10px_30px_rgba(17,24,39,0.16)]">
										<Calendar
											value={ null === draft.restDays ? null : dateIn( draft.restDays ) }
											onSelect={ ( date ) => {
												setDuration( daysUntil( date ) );
												setCalendar( false );
											} }
										/>
									</div>
								</div>
							) }
						</div>

						<p className="nc-mb-0 nc-mt-2.5 nc-text-[11.5px] nc-leading-4 nc-tabular-nums nc-text-zinc-400">
							{ null === draft.restDays
								? __( 'This notice stays hidden permanently.', 'sparkelevate-notice-control' )
								: sprintf(
									/* translators: 1: formatted date, 2: number of days. */
									_n(
										'Reappears on %1$s · %2$d day left.',
										'Reappears on %1$s · %2$d days left.',
										draft.restDays,
										'sparkelevate-notice-control'
									),
									formatDateIn( draft.restDays ),
									draft.restDays
								) }
						</p>
					</section>

					{ currentUser.isAdmin && (
						<section className="nc-mt-6">
							<FieldLabel>{ __( 'Hidden for', 'sparkelevate-notice-control' ) }</FieldLabel>

							{ /* "All users" is exclusive — it beats any individual selection. */ }
							<div
								className={ `nc-mt-2 nc-flex nc-items-center nc-gap-3 nc-rounded-lg nc-border nc-border-solid nc-p-3 nc-transition ${
									draft.global ? 'nc-border-kobaltLine nc-bg-kobaltSoft' : 'nc-border-line nc-bg-white'
								}` }
							>
								<span
									className={ `nc-flex nc-h-8 nc-w-8 nc-shrink-0 nc-items-center nc-justify-center nc-rounded-lg ${
										draft.global ? 'nc-bg-white nc-text-kobalt' : 'nc-bg-surfaceInfo nc-text-zinc-500'
									}` }
								>
									<IconWorld size={ 16 } />
								</span>
								<span className="nc-min-w-0 nc-flex-1">
									<span className="nc-block nc-text-[13px] nc-font-medium nc-leading-[18px] nc-text-ink">
										{ __( 'All users of this website', 'sparkelevate-notice-control' ) }
									</span>
									<span
										className={ `nc-mt-0.5 nc-block nc-text-[11.5px] nc-leading-4 ${
											draft.global ? 'nc-text-kobalt' : 'nc-text-zinc-500'
										}` }
									>
										{ draft.global
											? __( 'The notice is hidden for all users of this website.', 'sparkelevate-notice-control' )
											: __( 'Disabled: the audience is defined individually below.', 'sparkelevate-notice-control' ) }
									</span>
								</span>
								<Toggle
									on={ draft.global }
									onChange={ ( on ) => setDraft( ( current ) => ( { ...current, global: on } ) ) }
									label={ __( 'Hide for all users', 'sparkelevate-notice-control' ) }
								/>
							</div>

							{ /* Combinable: myself + roles + individual users. Hidden
							     entirely (not grayed out) while "all users" is on — the
							     selection stays in the draft and returns on switch-off. */ }
							{ ! draft.global && (
								<div className="nc-anim-fade-in nc-mt-3 nc-grid nc-gap-2">
									<button
										type="button"
										onClick={ () => setDraft( ( current ) => ( { ...current, self: ! current.self } ) ) }
										className={ `nc-flex nc-w-full nc-cursor-pointer nc-items-center nc-gap-3 nc-rounded-lg nc-border nc-border-solid nc-p-3 nc-text-left nc-transition focus:nc-outline-none focus-visible:nc-ring-2 focus-visible:nc-ring-kobalt ${
											draft.self
												? 'nc-border-kobalt nc-bg-kobaltSoft'
												: 'nc-border-line nc-bg-white hover:nc-border-zinc-300'
										}` }
									>
										<span
											className={ `nc-flex nc-h-8 nc-w-8 nc-shrink-0 nc-items-center nc-justify-center nc-rounded-lg nc-transition ${
												draft.self ? 'nc-bg-white nc-text-kobalt' : 'nc-bg-surfaceInfo nc-text-zinc-500'
											}` }
										>
											<IconUser size={ 16 } />
										</span>
										<span className="nc-min-w-0 nc-flex-1">
											<span className="nc-block nc-text-[13px] nc-font-medium nc-leading-[18px] nc-text-ink">
												{ __( 'Myself', 'sparkelevate-notice-control' ) }
											</span>
											<span className="nc-mt-0.5 nc-block nc-text-[11.5px] nc-leading-4 nc-text-zinc-500">
												{ currentUser.name }
												{ userRole ? ` — ${ userRole }` : '' }
											</span>
										</span>
										<IconCircleCheckFilled
											size={ 17 }
											className={ `nc-shrink-0 nc-text-kobalt nc-transition ${
												draft.self ? 'nc-opacity-100' : 'nc-opacity-0'
											}` }
										/>
									</button>

									<AssignBlock
										icon={ IconUsersGroup }
										title={ __( 'Specific roles', 'sparkelevate-notice-control' ) }
										hint={ __( 'No role selected', 'sparkelevate-notice-control' ) }
										names={ draft.roles
											.map( ( slug ) => ( roles.find( ( role ) => role.id === slug ) || {} ).name )
											.filter( Boolean ) }
										open={ 'roles' === open }
										setOpen={ () => setOpen( 'roles' === open ? null : 'roles' ) }
									>
										<RoleList
											roles={ roles }
											selected={ draft.roles }
											onToggle={ ( id ) => toggleList( 'roles', id ) }
										/>
									</AssignBlock>

									<AssignBlock
										icon={ IconUserCheck }
										title={ __( 'Specific users', 'sparkelevate-notice-control' ) }
										hint={ __( 'No user selected', 'sparkelevate-notice-control' ) }
										names={ draft.users.map( ( user ) => user.name ) }
										open={ 'users' === open }
										setOpen={ () => setOpen( 'users' === open ? null : 'users' ) }
									>
										<UserSearch
											selected={ draft.users }
											onAdd={ ( user ) =>
												setDraft( ( current ) => ( { ...current, users: [ ...current.users, user ] } ) )
											}
											onRemove={ ( id ) =>
												setDraft( ( current ) => ( {
													...current,
													users: current.users.filter( ( user ) => user.id !== id ),
												} ) )
											}
										/>
									</AssignBlock>
								</div>
							) }

							{ /* Only the warning — what is selected is shown in the blocks. */ }
							{ empty && (
								<p className="nc-mb-0 nc-mt-3 nc-flex nc-items-start nc-gap-2 nc-text-[11.5px] nc-leading-4 nc-text-kobalt">
									<IconAlertTriangle size={ 14 } className="nc-mt-[1px] nc-shrink-0" />
									{ __( 'No audience selected — the notice would stay visible for all users.', 'sparkelevate-notice-control' ) }
								</p>
							) }
						</section>
					) }
				</div>

				<div className="nc-flex nc-shrink-0 nc-items-center nc-justify-between nc-gap-3 nc-border-0 nc-border-t nc-border-solid nc-border-line nc-bg-surface nc-px-6 nc-py-3.5">
					<Button variant="quiet" small icon={ IconRotate } onClick={ onRestore }>
						{ __( 'Show again', 'sparkelevate-notice-control' ) }
					</Button>
					<div className="nc-flex nc-items-center nc-gap-2">
						<Button onClick={ onClose }>{ __( 'Cancel', 'sparkelevate-notice-control' ) }</Button>
						<Button
							variant="primary"
							icon={ IconCheck }
							disabled={ empty }
							title={ empty ? __( 'Please select at least one user or role.', 'sparkelevate-notice-control' ) : undefined }
							onClick={ save }
						>
							{ __( 'Save', 'sparkelevate-notice-control' ) }
						</Button>
					</div>
				</div>
			</div>
		</div>
	);
}
