/**
 * The dashboard app: list of snoozed notices with filters, editing,
 * restoring (single and all), settings, and undo toasts.
 */
import { createInterpolateElement, useCallback, useEffect, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { createSnooze, listSnoozes, restoreAll, restoreSnooze, saveSettings, updateSnooze } from '../shared/api';
import { Button } from '../shared/components';
import { ToastStack } from '../shared/toast';
import { IconBellOff, IconHelp, IconRotate, IconSettings } from '../shared/icons';
import { SnoozeCard } from './card';
import { EditModal } from './edit-modal';
import { ConfirmModal, SettingsModal } from './modals';
import { SupportButton } from './support-button';

const FILTERS = [ 'all', 'temporary', 'permanent' ];

let toastCounter = 0;

/**
 * Payload that re-creates a restored entry unchanged (undo).
 *
 * @param {Object} entry Prepared entry.
 * @return {Object} Create payload.
 */
function recreatePayload( entry ) {
	return {
		html: entry.html,
		source: entry.source,
		name: entry.name,
		css_class: entry.cssClass,
		days: entry.days || null,
		expires_at: entry.expires,
		scope: {
			global: entry.scope.global,
			roles: entry.scope.roles,
			users: entry.scope.users.map( ( user ) => user.id ),
		},
	};
}

/**
 * The plugin's own footer, replacing the WordPress one on this screen.
 *
 * WordPress pins #wpfooter to the bottom of the whole admin frame, so a
 * long admin menu pushes it far below the actual content. This one stays
 * fixed at the bottom edge of the window while scrolling; the positioning
 * lives in the stylesheet because it has to follow the admin menu width.
 *
 * @param {Object} props         Props.
 * @param {string} props.version Plugin version.
 */
function AppFooter( { version } ) {
	return (
		<footer className="nc-app-footer nc-flex nc-flex-wrap nc-items-center nc-gap-x-2 nc-gap-y-1 nc-text-[13px] nc-text-[#646970]">
			<span className="nc-tabular-nums">
				{ sprintf(
					/* translators: %s: plugin version number. */
					__( 'Version %s', 'sparkelevate-notice-control' ),
					version
				) }
			</span>
			<span aria-hidden="true" className="nc-text-zinc-400">
				|
			</span>
			{ /* wp-exclude-emoji keeps WordPress from swapping the heart for an
			     image hosted on s.w.org — the character renders fine on its
			     own and needs no external request. */ }
			<span className="wp-exclude-emoji">
				{ createInterpolateElement(
					__(
						'Crafted with ❤️ by Damian Strohmaier @ <link>SparkElevate</link>.',
						'sparkelevate-notice-control'
					),
					{
						link: (
							// eslint-disable-next-line jsx-a11y/anchor-has-content
							<a
								href="https://sparkelevatelabs.com/"
								target="_blank"
								rel="noopener noreferrer"
								className="nc-text-kobalt hover:nc-text-kobaltHover"
							/>
						),
					}
				) }
			</span>
		</footer>
	);
}

/**
 * The app.
 *
 * @param {Object} props      Props.
 * @param {Object} props.data Bootstrap data from PHP.
 */
export function App( { data } ) {
	const [ entries, setEntries ] = useState( data.entries || [] );
	const [ leaving, setLeaving ] = useState( [] );
	const [ filter, setFilter ] = useState( 'all' );
	const [ editing, setEditing ] = useState( null );
	const [ restoreAsk, setRestoreAsk ] = useState( null );
	const [ restoreAllAsk, setRestoreAllAsk ] = useState( false );
	const [ settingsOpen, setSettingsOpen ] = useState( false );
	const [ supportOpen, setSupportOpen ] = useState( false );
	const [ settings, setSettings ] = useState( data.settings );
	const [ toasts, setToasts ] = useState( [] );

	const currentUser = data.currentUser;
	const roles = data.roles || [];

	// Admin notices sit above this page too, so a notice can be snoozed
	// while the dashboard is open. The notice bundle announces that, and
	// the list follows along instead of waiting for a reload.
	useEffect( () => {
		const onSnoozed = ( event ) =>
			setEntries( ( current ) => [
				event.detail,
				...current.filter( ( entry ) => entry.id !== event.detail.id ),
			] );
		const onRestored = ( event ) =>
			setEntries( ( current ) => current.filter( ( entry ) => entry.id !== event.detail.id ) );

		window.addEventListener( 'sparkelevate-notice-control:snoozed', onSnoozed );
		window.addEventListener( 'sparkelevate-notice-control:restored', onRestored );

		return () => {
			window.removeEventListener( 'sparkelevate-notice-control:snoozed', onSnoozed );
			window.removeEventListener( 'sparkelevate-notice-control:restored', onRestored );
		};
	}, [] );

	const showToast = useCallback( ( text, hint = null, actions = [] ) => {
		toastCounter += 1;
		const id = toastCounter;

		setToasts( ( current ) => [ ...current, { id, text, hint, actions } ] );
	}, [] );

	const dismissToast = ( id ) => setToasts( ( current ) => current.filter( ( toast ) => toast.id !== id ) );

	const showError = useCallback(
		( error ) => showToast( ( error && error.message ) || __( 'Something went wrong. Please try again.', 'sparkelevate-notice-control' ) ),
		[ showToast ]
	);

	/**
	 * Runs the exit animation for an entry, then finishes.
	 *
	 * @param {string}   id     Entry ID.
	 * @param {Function} finish Completion callback.
	 */
	const animateOut = ( id, finish ) => {
		setLeaving( ( current ) => [ ...current, id ] );
		window.setTimeout( () => {
			setLeaving( ( current ) => current.filter( ( item ) => item !== id ) );
			finish();
		}, 300 );
	};

	/* -------------------------------------------------------------- */
	/* Restore one                                                     */
	/* -------------------------------------------------------------- */

	const confirmRestore = ( entry ) => {
		setRestoreAsk( null );
		const index = entries.findIndex( ( item ) => item.id === entry.id );

		animateOut( entry.id, () => {
			setEntries( ( current ) => current.filter( ( item ) => item.id !== entry.id ) );

			restoreSnooze( entry.id )
				.then( () => {
					showToast(
						sprintf(
							/* translators: %s: source name of the notice. */
							__( 'The notice from “%s” will be shown again.', 'sparkelevate-notice-control' ),
							entry.name
						),
						null,
						[
							{
								label: __( 'Undo', 'sparkelevate-notice-control' ),
								deadline: true,
								onClick: () => {
									createSnooze( recreatePayload( entry ) )
										.then( ( recreated ) => {
											setEntries( ( current ) => {
												const copy = [ ...current ];
												copy.splice( Math.min( index < 0 ? copy.length : index, copy.length ), 0, recreated );

												return copy;
											} );
										} )
										.catch( showError );
								},
							},
						]
					);
				} )
				.catch( ( error ) => {
					setEntries( ( current ) => [ entry, ...current ] );
					showError( error );
				} );
		} );
	};

	/* -------------------------------------------------------------- */
	/* Restore all                                                     */
	/* -------------------------------------------------------------- */

	const confirmRestoreAll = () => {
		setRestoreAllAsk( false );
		const snapshot = entries;
		const count = entries.length;

		setEntries( [] );

		restoreAll()
			.then( () => {
				showToast(
					sprintf(
						/* translators: %d: number of notices. */
						_n(
							'%d notice will be shown again.',
							'%d notices will be shown again.',
							count,
							'sparkelevate-notice-control'
						),
						count
					),
					null,
					[
						{
							label: __( 'Undo', 'sparkelevate-notice-control' ),
							deadline: true,
							onClick: () => {
								// Reloading afterwards: restoring many notices at once
								// also brings them back at the top of this very page,
								// and only a fresh load shows that.
								Promise.all( snapshot.map( ( entry ) => createSnooze( recreatePayload( entry ) ) ) )
									.then( () => window.location.reload() )
									.catch( ( error ) => {
										showError( error );
										listSnoozes().then( setEntries );
									} );
							},
						},
					]
				);
			} )
			.catch( ( error ) => {
				setEntries( snapshot );
				showError( error );
			} );
	};

	/* -------------------------------------------------------------- */
	/* Edit                                                            */
	/* -------------------------------------------------------------- */

	const saveEdit = ( payload ) => {
		const target = editing;
		setEditing( null );

		updateSnooze( target.id, payload )
			.then( ( updated ) => {
				setEntries( ( current ) => current.map( ( item ) => ( item.id === target.id ? updated : item ) ) );
				showToast(
					sprintf(
						/* translators: %s: source name of the notice. */
						__( '“%s” updated.', 'sparkelevate-notice-control' ),
						target.name
					)
				);
			} )
			.catch( showError );
	};

	/* -------------------------------------------------------------- */
	/* Settings                                                        */
	/* -------------------------------------------------------------- */

	const saveSettingsDraft = ( draft ) => {
		const languageChanged = draft.language !== settings.language;

		saveSettings( { language: draft.language, global_default: draft.globalDefault } )
			.then( ( stored ) => {
				setSettings( stored );
				setSettingsOpen( false );
				showToast( __( 'Settings saved.', 'sparkelevate-notice-control' ) );

				// The interface language is applied server-side; reload so all
				// strings switch over.
				if ( languageChanged ) {
					window.setTimeout( () => window.location.reload(), 800 );
				}
			} )
			.catch( showError );
	};

	/* -------------------------------------------------------------- */
	/* Derived list                                                    */
	/* -------------------------------------------------------------- */

	const matches = ( entry ) => {
		if ( 'temporary' === filter ) {
			return null !== entry.restDays;
		}

		if ( 'permanent' === filter ) {
			return null === entry.restDays;
		}

		return true;
	};
	const counts = {
		all: entries.length,
		temporary: entries.filter( ( entry ) => null !== entry.restDays ).length,
		permanent: entries.filter( ( entry ) => null === entry.restDays ).length,
	};
	const visible = entries.filter( matches );

	const filterLabels = {
		all: __( 'All', 'sparkelevate-notice-control' ),
		temporary: __( 'Temporary', 'sparkelevate-notice-control' ),
		permanent: __( 'Permanent', 'sparkelevate-notice-control' ),
	};

	return (
		<div className="nc-font-sans wp-exclude-emoji">
			<main className="nc-max-w-[1100px] nc-rounded-lg nc-border nc-border-solid nc-border-line nc-bg-surface nc-px-10 nc-py-8">
				{ /* Only title and buttons share the row — the description sits
				     below and gets the full width. */ }
				<div className="nc-flex nc-items-start nc-justify-between nc-gap-4">
					{ /* The product name, not a translatable string. */ }
					<h1 className="nc-m-0 nc-text-[22px] nc-font-semibold nc-tracking-tight nc-text-ink">
						SparkElevate Notice Control
					</h1>
					<div className="nc-flex nc-shrink-0 nc-items-center nc-gap-2">
						<Button small icon={ IconSettings } onClick={ () => setSettingsOpen( true ) }>
							{ __( 'Settings', 'sparkelevate-notice-control' ) }
						</Button>
						{ /* Same panel as the floating button — reachable even when
						     that one is scrolled out of sight. */ }
						<Button small icon={ IconHelp } onClick={ () => setSupportOpen( ( current ) => ! current ) }>
							{ __( 'Help & support', 'sparkelevate-notice-control' ) }
						</Button>
					</div>
				</div>

				{ /* "Currently" refers to the configured default — the sentence
				     describes the state rather than asserting it. */ }
				<p className="nc-mb-0 nc-mt-2 nc-max-w-[560px] nc-text-[13px] nc-leading-5 nc-text-zinc-500">
					{ createInterpolateElement(
						settings.globalDefault
							? __(
								'All hidden notices. Currently new snoozes are hidden <strong>for all users</strong> by default — but you can adjust this individually for every notice.',
								'sparkelevate-notice-control'
							)
							: __(
								'All hidden notices. Currently new snoozes are hidden <strong>only for you</strong> by default — but you can adjust this individually for every notice.',
								'sparkelevate-notice-control'
							),
						{ strong: <strong className="nc-font-semibold nc-text-kobalt" /> }
					) }
				</p>

				{ /* The restore-all action sits with the filters, not with the
				     title: both act on the list below. */ }
				<div className="nc-mt-5 nc-flex nc-flex-wrap nc-items-center nc-justify-between nc-gap-3">
					<div className="nc-flex nc-flex-wrap nc-items-center nc-gap-1.5">
						{ FILTERS.map( ( key ) => (
							<button
								key={ key }
								type="button"
								onClick={ () => setFilter( key ) }
								className={ `nc-flex nc-cursor-pointer nc-items-center nc-gap-1.5 nc-rounded-full nc-border nc-border-solid nc-px-3 nc-py-1 nc-text-[12px] nc-font-medium nc-transition ${
									filter === key
										? 'nc-border-kobalt nc-bg-kobalt nc-text-white'
										: 'nc-border-line nc-bg-white nc-text-zinc-600 hover:nc-border-kobalt hover:nc-text-kobalt'
								}` }
							>
								{ filterLabels[ key ] }
								<span className={ `nc-tabular-nums ${ filter === key ? 'nc-text-white/70' : 'nc-text-zinc-400' }` }>
									{ counts[ key ] }
								</span>
							</button>
						) ) }
					</div>

					{ entries.length > 0 && (
						<Button small icon={ IconRotate } onClick={ () => setRestoreAllAsk( true ) }>
							{ __( 'Show all again', 'sparkelevate-notice-control' ) }
						</Button>
					) }
				</div>

				{ 0 === visible.length ? (
					<div className="nc-mt-4 nc-flex nc-flex-col nc-items-center nc-justify-center nc-rounded-xl nc-border nc-border-dashed nc-border-line nc-bg-white nc-px-6 nc-py-16 nc-text-center">
						<span className="nc-flex nc-h-14 nc-w-14 nc-items-center nc-justify-center nc-rounded-2xl nc-bg-kobaltSoft nc-text-kobalt">
							<IconBellOff size={ 26 } />
						</span>
						<p className="nc-mb-0 nc-mt-4 nc-text-[14px] nc-font-semibold nc-text-ink">
							{ entries.length
								? __( 'No entry in this filter.', 'sparkelevate-notice-control' )
								: __( 'No notices hidden.', 'sparkelevate-notice-control' ) }
						</p>
						<p className="nc-mb-0 nc-mt-1 nc-max-w-[400px] nc-text-[13px] nc-leading-[19px] nc-text-zinc-500">
							{ entries.length
								? __( 'Choose the “All” filter to show every hidden notice.', 'sparkelevate-notice-control' )
								: __(
									'As soon as you hide a notice in the backend it appears here as a card — with remaining time and scope.',
									'sparkelevate-notice-control'
								) }
						</p>
					</div>
				) : (
					<div
						className="nc-mt-3 nc-grid nc-auto-rows-fr nc-gap-3"
						style={ { gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' } }
					>
						{ visible.map( ( entry, index ) => (
							<SnoozeCard
								key={ entry.id }
								entry={ entry }
								index={ index }
								leaving={ leaving.includes( entry.id ) }
								currentUserId={ currentUser.id }
								roles={ roles }
								onEdit={ () => setEditing( entry ) }
								onRestore={ () => setRestoreAsk( entry ) }
							/>
						) ) }
					</div>
				) }
			</main>

			{ restoreAsk && (
				<ConfirmModal
					title={ sprintf(
						/* translators: %s: source name of the notice. */
						__( 'Show “%s” again?', 'sparkelevate-notice-control' ),
						restoreAsk.name
					) }
					sentence={ __(
						'The snooze will be lifted. This notice will then reappear in the backend:',
						'sparkelevate-notice-control'
					) }
					preview={ restoreAsk }
					action={ __( 'Show again', 'sparkelevate-notice-control' ) }
					variant="primary"
					onConfirm={ () => confirmRestore( restoreAsk ) }
					onClose={ () => setRestoreAsk( null ) }
				/>
			) }

			{ editing && (
				<EditModal
					entry={ editing }
					currentUser={ currentUser }
					userRole={ data.userRole }
					roles={ roles }
					onClose={ () => setEditing( null ) }
					onSave={ saveEdit }
					onRestore={ () => {
						const entry = editing;
						setEditing( null );
						setRestoreAsk( entry );
					} }
				/>
			) }

			{ restoreAllAsk && (
				<ConfirmModal
					title={ __( 'Show all notices again?', 'sparkelevate-notice-control' ) }
					sentence={ sprintf(
						/* translators: %d: total number of hidden notices. */
						_n(
							'The list will be emptied. %d notice reappears the next time the backend loads — including notices hidden for other roles or users.',
							'The list will be emptied. All %d notices reappear the next time the backend loads — including notices hidden for other roles or users.',
							entries.length,
							'sparkelevate-notice-control'
						),
						entries.length
					) }
					action={ __( 'Show all again', 'sparkelevate-notice-control' ) }
					onConfirm={ confirmRestoreAll }
					onClose={ () => setRestoreAllAsk( false ) }
				/>
			) }

			{ settingsOpen && (
				<SettingsModal
					settings={ settings }
					languages={ data.languages }
					isAdmin={ currentUser.isAdmin }
					onSave={ saveSettingsDraft }
					onClose={ () => setSettingsOpen( false ) }
				/>
			) }

			<AppFooter version={ data.version } />

			<SupportButton version={ data.version } open={ supportOpen } onOpenChange={ setSupportOpen } />

			<ToastStack toasts={ toasts } onDismiss={ dismissToast } />
		</div>
	);
}
