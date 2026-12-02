/**
 * Entry point for the notice controls: finds every notice the PHP
 * interceptor annotated, attaches the snooze control (or the protection
 * badge) and handles snoozing with undo.
 */
import domReady from '@wordpress/dom-ready';
import { createRoot, useCallback, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { createSnooze, restoreSnooze } from '../shared/api';
import { ToastStack } from '../shared/toast';
import { ProtectedBadge, SnoozeControl, snoozeToastText } from './snooze-control';
import './style.scss';

let toastCounter = 0;
let pushToast = null;

/**
 * Toast host mounted once per page; exposes its push function through
 * the module-level `pushToast`.
 */
function ToastHost() {
	const [ toasts, setToasts ] = useState( [] );

	pushToast = useCallback( ( text, hint, actions ) => {
		toastCounter += 1;
		const id = toastCounter;

		setToasts( ( current ) => [ ...current, { id, text, hint, actions } ] );
	}, [] );

	const dismiss = ( id ) => setToasts( ( current ) => current.filter( ( toast ) => toast.id !== id ) );

	return <ToastStack toasts={ toasts } onDismiss={ dismiss } />;
}

/**
 * Shows a toast.
 *
 * @param {string} text    Main text.
 * @param {string} hint    Muted suffix.
 * @param {Array}  actions Action list.
 */
function showToast( text, hint = null, actions = [] ) {
	if ( pushToast ) {
		pushToast( text, hint, actions );
	}
}

/**
 * Collapses a snoozed notice with the exit animation, then hides it.
 *
 * @param {HTMLElement} notice Notice element.
 */
function collapseNotice( notice ) {
	notice.style.maxHeight = `${ notice.offsetHeight }px`;

	// Force a reflow so the transition starts from the measured height.
	void notice.offsetHeight;
	notice.classList.add( 'nc-leaving' );

	window.setTimeout( () => {
		notice.hidden = true;
	}, 300 );
}

/**
 * Reverses collapseNotice(), used by undo.
 *
 * @param {HTMLElement} notice Notice element.
 */
function expandNotice( notice ) {
	notice.hidden = false;
	notice.classList.remove( 'nc-leaving' );
	notice.style.maxHeight = '';
}

/**
 * The original notice markup, without the plugin's own additions.
 *
 * @param {HTMLElement} notice Notice element.
 * @return {string} Clean outer HTML.
 */
function cleanNoticeHtml( notice ) {
	const clone = notice.cloneNode( true );

	clone
		.querySelectorAll( '.nc-control-host, .nc-badge-host, .notice-dismiss' )
		.forEach( ( node ) => node.remove() );
	clone.removeAttribute( 'data-sparkelevate-notice-control' );
	clone.classList.remove( 'nc-notice', 'nc-open', 'nc-leaving' );
	clone.removeAttribute( 'style' );
	clone.removeAttribute( 'hidden' );

	return clone.outerHTML;
}

/**
 * Puts the snooze control on the same centre line as the notice's own
 * dismiss button, just to its left.
 *
 * Measured rather than hard-coded: WordPress has changed the size and
 * offset of that button between releases, and plugins style it too.
 * Runs when the notice is hovered, which is also when the control
 * becomes visible — by then the button is definitely in the DOM.
 *
 * @param {HTMLElement} notice Notice element.
 * @param {HTMLElement} host   Container of the snooze control.
 */
function alignToDismissButton( notice, host ) {
	const dismiss = notice.querySelector( '.notice-dismiss, [class*="dismiss"]' );

	if ( ! dismiss || dismiss === host || host.contains( dismiss ) ) {
		return;
	}

	const noticeBox = notice.getBoundingClientRect();
	const dismissBox = dismiss.getBoundingClientRect();

	if ( ! dismissBox.width ) {
		return;
	}

	const centre = dismissBox.top + dismissBox.height / 2 - noticeBox.top;
	const gap = 6;

	host.style.top = `${ Math.round( centre - host.offsetHeight / 2 ) }px`;
	host.style.right = `${ Math.round( noticeBox.right - dismissBox.left + gap ) }px`;
}

/**
 * Attaches the control to one annotated notice.
 *
 * @param {HTMLElement} notice Notice element.
 * @param {Object}      data   Bootstrap data.
 */
function attachControl( notice, data ) {
	let info;

	try {
		info = JSON.parse( notice.getAttribute( 'data-sparkelevate-notice-control' ) );
	} catch ( error ) {
		return;
	}

	if ( ! info || ! info.id ) {
		return;
	}

	notice.classList.add( 'nc-notice' );

	const host = document.createElement( 'div' );
	// The badge positions itself against the notice, so its host must stay
	// unpositioned; the control's host is the absolutely placed one.
	host.className = info.protected ? 'nc-badge-host' : 'nc-control-host';
	notice.appendChild( host );
	const root = createRoot( host );

	if ( info.protected ) {
		root.render( <ProtectedBadge /> );

		return;
	}

	const handleSnooze = ( days ) => {
		collapseNotice( notice );

		createSnooze( {
			html: cleanNoticeHtml( notice ),
			source: info.source,
			name: info.name,
			css_class: notice.className.replace( /\bnc-[\w-]+\b/g, ' ' ).trim(),
			days,
		} )
			.then( ( entry ) => {
				// Tells the dashboard app — a separate bundle, but on the same
				// page when snoozing happens on the plugin's own screen — to
				// add the card without a reload.
				window.dispatchEvent( new CustomEvent( 'sparkelevate-notice-control:snoozed', { detail: entry } ) );

				showToast(
					snoozeToastText( days ),
					// Taken from what the server actually stored, not from the
					// settings this page was loaded with — those go stale as
					// soon as the setting is changed without a reload.
					entry.scope.global
						? __( 'Applies to all users.', 'sparkelevate-notice-control' )
						: __( 'Applies only to you.', 'sparkelevate-notice-control' ),
					[
						{
							label: __( 'Undo', 'sparkelevate-notice-control' ),
							deadline: true,
							onClick: () => {
								restoreSnooze( entry.id ).then( () => {
									expandNotice( notice );
									window.dispatchEvent(
										new CustomEvent( 'sparkelevate-notice-control:restored', { detail: { id: entry.id } } )
									);
								} );
							},
						},
					]
				);
			} )
			.catch( ( error ) => {
				expandNotice( notice );
				showToast( error.message || __( 'The notice could not be hidden.', 'sparkelevate-notice-control' ) );
			} );
	};

	root.render(
		<SnoozeControl
			globalDefault={ data.settings.globalDefault }
			settingsUrl={ data.settingsUrl }
			onSnooze={ handleSnooze }
			onOpenChange={ ( open ) => notice.classList.toggle( 'nc-open', open ) }
		/>
	);

	notice.addEventListener( 'mouseenter', () => alignToDismissButton( notice, host ) );
	window.requestAnimationFrame( () => alignToDismissButton( notice, host ) );
}

domReady( () => {
	const data = window.sparkElevateNoticeControlNotices;

	if ( ! data ) {
		return;
	}

	const toastMount = document.createElement( 'div' );
	document.body.appendChild( toastMount );
	createRoot( toastMount ).render( <ToastHost /> );

	document.querySelectorAll( '[data-sparkelevate-notice-control]' ).forEach( ( notice ) => attachControl( notice, data ) );
} );
