/**
 * Toast notifications with optional undo action and expiry bar.
 */
import { useEffect } from '@wordpress/element';

export const TOAST_DURATION = 6000;

/**
 * A single toast.
 *
 * @param {Object}   props           Props.
 * @param {Object}   props.toast     Toast data: { text, hint, actions }.
 * @param {Function} props.onDismiss Removal handler.
 */
export function Toast( { toast, onDismiss } ) {
	const actions = toast.actions || [];
	// While undo is possible, a bar shows the remaining time — otherwise
	// users have to guess how long the offer stands.
	const withDeadline = actions.some( ( action ) => action.deadline );

	useEffect( () => {
		const timer = setTimeout( onDismiss, TOAST_DURATION );

		return () => clearTimeout( timer );
	}, [ onDismiss ] );

	return (
		<div className="nc-toast nc-relative nc-flex nc-max-w-[520px] nc-items-center nc-gap-4 nc-overflow-hidden nc-rounded-lg nc-bg-ink nc-px-4 nc-py-3 nc-text-[13px] nc-leading-[18px] nc-text-white nc-shadow-[0_16px_40px_rgba(17,24,39,0.28)]">
			<span className="nc-flex-1">
				{ toast.text }{ ' ' }
				{ toast.hint && <span className="nc-text-white/60">{ toast.hint }</span> }
			</span>

			{ actions.map( ( action ) => (
				<button
					type="button"
					key={ action.label }
					onClick={ () => {
						action.onClick();
						onDismiss();
					} }
					className="nc-shrink-0 nc-cursor-pointer nc-border-0 nc-bg-transparent nc-p-0 nc-font-semibold nc-text-[#8ec7f0] nc-underline nc-underline-offset-[3px] hover:nc-text-white"
				>
					{ action.label }
				</button>
			) ) }

			{ withDeadline && (
				<span aria-hidden="true" className="nc-toast-bar" style={ { animationDuration: `${ TOAST_DURATION }ms` } } />
			) }
		</div>
	);
}

/**
 * Fixed-position stack of toasts.
 *
 * @param {Object}   props           Props.
 * @param {Array}    props.toasts    Toast list.
 * @param {Function} props.onDismiss Removal handler receiving the toast id.
 */
export function ToastStack( { toasts, onDismiss } ) {
	return (
		// nc-active lets the stylesheet react to a toast being on screen —
		// the plugin footer fades out underneath it. The two bundles each
		// render their own stack, so the DOM is what they share.
		<div className={ `nc-toast-stack wp-exclude-emoji${ toasts.length ? ' nc-active' : '' }` }>
			{ toasts.map( ( toast ) => (
				<Toast key={ toast.id } toast={ toast } onDismiss={ () => onDismiss( toast.id ) } />
			) ) }
		</div>
	);
}
