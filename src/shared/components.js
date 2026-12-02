/**
 * Shared UI building blocks, mirroring the approved UI prototype.
 */
import { useEffect } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';

/* ------------------------------------------------------------------ */
/* Hooks                                                               */
/* ------------------------------------------------------------------ */

/**
 * Calls the handler when Escape is pressed.
 *
 * @param {Function} onClose Close handler.
 */
export function useEscape( onClose ) {
	useEffect( () => {
		const handler = ( event ) => {
			if ( 'Escape' === event.key ) {
				onClose();
			}
		};

		document.addEventListener( 'keydown', handler );

		return () => document.removeEventListener( 'keydown', handler );
	}, [ onClose ] );
}

/**
 * Calls the handler on any mousedown outside the referenced element.
 *
 * @param {Object}   ref     React ref of the element.
 * @param {boolean}  active  Whether the listener is active.
 * @param {Function} onClose Close handler.
 */
export function useOutsideClick( ref, active, onClose ) {
	useEffect( () => {
		if ( ! active ) {
			return undefined;
		}

		const handler = ( event ) => {
			if ( ref.current && ! ref.current.contains( event.target ) ) {
				onClose();
			}
		};

		document.addEventListener( 'mousedown', handler );

		return () => document.removeEventListener( 'mousedown', handler );
	}, [ ref, active, onClose ] );
}

/**
 * Scrolls an element into the visible area of the scrolling dialog body.
 *
 * Deliberately hand-rolled instead of scrollIntoView: its "nearest"
 * behaves differently across browsers, running scroll animations and
 * reduced-motion settings — this is deterministic.
 *
 * @param {HTMLElement} element Element to reveal.
 * @param {number}      margin  Extra margin in px.
 * @param {boolean}     smooth  Whether to animate.
 */
export function scrollIntoBox( element, margin = 16, smooth = true ) {
	if ( ! element ) {
		return;
	}

	const box = element.closest( '.nc-scrollbox' );

	if ( ! box ) {
		return;
	}

	const elementRect = element.getBoundingClientRect();
	const boxRect = box.getBoundingClientRect();
	const overflowBottom = elementRect.bottom + margin - boxRect.bottom;
	const overflowTop = boxRect.top - elementRect.top;
	let target = box.scrollTop;

	if ( overflowBottom > 0 ) {
		target += overflowBottom;
	}

	// When scrolling up, the top edge wins: better to show the start of a
	// long list than its end.
	if ( overflowTop > 0 ) {
		target -= overflowTop;
	}

	if ( Math.round( target ) === Math.round( box.scrollTop ) ) {
		return;
	}

	box.scrollTo( { top: target, behavior: smooth ? 'smooth' : 'auto' } );
}

/* ------------------------------------------------------------------ */
/* Primitives                                                          */
/* ------------------------------------------------------------------ */

/**
 * Small uppercase field label.
 *
 * @param {Object} props          Props.
 * @param {*}      props.children Label content.
 */
export function FieldLabel( { children } ) {
	return (
		<span className="nc-block nc-text-[10.5px] nc-font-semibold nc-uppercase nc-tracking-[0.06em] nc-text-zinc-400">
			{ children }
		</span>
	);
}

/**
 * Standard button in the prototype's four variants.
 *
 * @param {Object}  props           Props.
 * @param {string}  props.variant   'primary' | 'secondary' | 'danger' | 'quiet'.
 * @param {boolean} props.small     Compact size.
 * @param {*}       props.icon      Icon component.
 * @param {*}       props.children  Button label.
 * @param {string}  props.className Extra classes.
 */
export function Button( { variant = 'secondary', small, icon: Icon, children, className = '', ...rest } ) {
	const base =
		'nc-inline-flex nc-items-center nc-justify-center nc-gap-2 nc-rounded-md nc-font-medium nc-transition nc-cursor-pointer focus:nc-outline-none focus-visible:nc-ring-2 focus-visible:nc-ring-kobalt focus-visible:nc-ring-offset-2 disabled:nc-cursor-not-allowed disabled:nc-opacity-40 nc-border nc-border-solid';
	const size = small ? 'nc-px-3 nc-py-1.5 nc-text-[12.5px]' : 'nc-px-3.5 nc-py-2 nc-text-[13px]';
	const style = {
		primary: 'nc-bg-kobalt nc-border-kobalt nc-text-white hover:nc-bg-kobaltHover',
		secondary: 'nc-border-line nc-bg-white nc-text-ink hover:nc-border-kobalt hover:nc-text-kobalt',
		danger: 'nc-bg-danger nc-border-danger nc-text-white hover:nc-bg-red-700',
		quiet: 'nc-border-transparent nc-bg-transparent nc-text-zinc-500 hover:nc-text-danger',
	}[ variant ];

	return (
		<button type="button" className={ `${ base } ${ size } ${ style } ${ className }` } { ...rest }>
			{ Icon && <Icon size={ 15 } /> }
			{ children }
		</button>
	);
}

/**
 * Small square icon-only button.
 *
 * @param {Object}  props        Props.
 * @param {*}       props.icon   Icon component.
 * @param {string}  props.title  Accessible label.
 * @param {boolean} props.danger Whether hover tints red.
 */
export function IconButton( { icon: Icon, title, danger, ...rest } ) {
	return (
		<button
			type="button"
			title={ title }
			aria-label={ title }
			className={ `nc-flex nc-h-7 nc-w-7 nc-cursor-pointer nc-items-center nc-justify-center nc-rounded-md nc-border nc-border-solid nc-border-transparent nc-bg-transparent nc-text-zinc-400 nc-transition hover:nc-border-line hover:nc-bg-white ${
				danger ? 'hover:nc-text-danger' : 'hover:nc-text-kobalt'
			} focus:nc-outline-none focus-visible:nc-ring-2 focus-visible:nc-ring-kobalt disabled:nc-pointer-events-none disabled:nc-opacity-30` }
			{ ...rest }
		>
			<Icon size={ 15 } />
		</button>
	);
}

/**
 * Toggle switch.
 *
 * @param {Object}   props          Props.
 * @param {boolean}  props.on       Current state.
 * @param {Function} props.onChange Change handler.
 * @param {string}   props.label    Accessible label.
 */
export function Toggle( { on, onChange, label } ) {
	return (
		<button
			type="button"
			role="switch"
			aria-checked={ on }
			aria-label={ label }
			onClick={ () => onChange( ! on ) }
			className={ `nc-relative nc-h-5 nc-w-9 nc-shrink-0 nc-cursor-pointer nc-rounded-full nc-border-0 nc-transition focus:nc-outline-none focus-visible:nc-ring-2 focus-visible:nc-ring-kobalt focus-visible:nc-ring-offset-2 ${
				on ? 'nc-bg-kobalt' : 'nc-bg-zinc-300'
			}` }
		>
			<span
				className={ `nc-absolute nc-top-0.5 nc-h-4 nc-w-4 nc-rounded-full nc-bg-white nc-shadow nc-transition-all ${
					on ? 'nc-left-[18px]' : 'nc-left-0.5'
				}` }
			/>
		</button>
	);
}

/* ------------------------------------------------------------------ */
/* Scope helpers                                                       */
/* ------------------------------------------------------------------ */

/**
 * Whether the scope covers nobody.
 *
 * @param {Object} scope Scope object.
 * @return {boolean} True when empty.
 */
export function scopeIsEmpty( scope ) {
	return ! scope.global && ! scope.users.length && ! scope.roles.length;
}

/**
 * Whether the scope should be highlighted as a warning: it either
 * covers everybody or nobody.
 *
 * @param {Object} scope Scope object.
 * @return {boolean} True when the scope warns.
 */
export function scopeWarns( scope ) {
	return !! scope.global || scopeIsEmpty( scope );
}

/**
 * Short scope summary for the card footer, e.g. "Me · 2 roles · 1 user".
 *
 * @param {Object} scope         Scope object.
 * @param {number} currentUserId Acting user's ID.
 * @return {string} Summary text.
 */
export function scopeSummary( scope, currentUserId ) {
	if ( scope.global ) {
		return __( 'All users', 'sparkelevate-notice-control' );
	}

	if ( scopeIsEmpty( scope ) ) {
		return __( 'No selection', 'sparkelevate-notice-control' );
	}

	const parts = [];
	const others = scope.users.filter( ( user ) => user.id !== currentUserId );

	if ( scope.users.some( ( user ) => user.id === currentUserId ) ) {
		parts.push( __( 'Me', 'sparkelevate-notice-control' ) );
	}

	if ( scope.roles.length ) {
		parts.push(
			sprintf(
				/* translators: %d: number of roles. */
				_n( '%d role', '%d roles', scope.roles.length, 'sparkelevate-notice-control' ),
				scope.roles.length
			)
		);
	}

	if ( others.length ) {
		parts.push(
			sprintf(
				/* translators: %d: number of users. */
				_n( '%d user', '%d users', others.length, 'sparkelevate-notice-control' ),
				others.length
			)
		);
	}

	return parts.join( ' · ' );
}

/**
 * Long scope description for tooltips and confirmation dialogs.
 *
 * @param {Object} scope         Scope object.
 * @param {number} currentUserId Acting user's ID.
 * @param {Array}  roles         Available roles ({id, name}).
 * @return {string} Description text.
 */
export function scopeSentence( scope, currentUserId, roles ) {
	if ( scope.global ) {
		return __( 'All users of this website', 'sparkelevate-notice-control' );
	}

	if ( scopeIsEmpty( scope ) ) {
		return __( 'No selection — the notice stays visible for all users', 'sparkelevate-notice-control' );
	}

	const parts = [];

	scope.users.forEach( ( user ) => {
		parts.push(
			user.id === currentUserId
				? sprintf(
					/* translators: %s: user display name. */
					__( '%s (you)', 'sparkelevate-notice-control' ),
					user.name
				)
				: user.name
		);
	} );

	scope.roles.forEach( ( slug ) => {
		const role = roles.find( ( entry ) => entry.id === slug );

		if ( role ) {
			parts.push( role.name );
		}
	} );

	return parts.join( ', ' );
}
