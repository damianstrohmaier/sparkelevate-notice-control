/**
 * Confirmation dialog and settings dialog — the same modal idiom as
 * the edit dialog.
 */
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button, Toggle, useEscape } from '../shared/components';
import { IconCheck, IconX } from '../shared/icons';
import { NoticePreview } from './notice-preview';

/**
 * Close icon in dialog headers.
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
 * Confirmation dialog. `preview` shows the notice in question in its
 * original form — so it is visible what will reappear in the backend.
 *
 * @param {Object}   props           Props.
 * @param {string}   props.title     Dialog title.
 * @param {string}   props.sentence  Explanation.
 * @param {string}   props.warning   Optional red warning line.
 * @param {Object}   props.preview   Optional entry to preview.
 * @param {string}   props.action    Label of the confirm button.
 * @param {string}   props.variant   Button variant of the confirm button.
 * @param {Function} props.onConfirm Confirm handler.
 * @param {Function} props.onClose   Close handler.
 */
export function ConfirmModal( { title, sentence, warning, preview, action, variant = 'danger', onConfirm, onClose } ) {
	useEscape( onClose );

	return (
		<div
			className="nc-anim-fade-in nc-fixed nc-inset-0 nc-z-[99999] nc-flex nc-items-center nc-justify-center nc-bg-ink/40 nc-p-4 nc-font-sans wp-exclude-emoji"
			onClick={ onClose }
			role="presentation"
		>
			<div
				role="dialog"
				aria-modal="true"
				className={ `nc-w-full ${
					preview ? 'nc-max-w-[620px]' : 'nc-max-w-[440px]'
				} nc-overflow-hidden nc-rounded-2xl nc-border nc-border-solid nc-border-line nc-bg-white nc-shadow-[0_24px_70px_rgba(17,24,39,0.28)]` }
				onClick={ ( event ) => event.stopPropagation() }
			>
				<div className="nc-px-6 nc-pb-5 nc-pt-6">
					<h2 className="nc-m-0 nc-text-[15px] nc-font-semibold nc-tracking-tight nc-text-ink">{ title }</h2>
					<p className="nc-mb-0 nc-mt-2 nc-text-[13px] nc-leading-[19px] nc-text-zinc-600">{ sentence }</p>
					{ warning && (
						<p className="nc-mb-0 nc-mt-3 nc-text-[12.5px] nc-leading-[18px] nc-text-danger">{ warning }</p>
					) }
				</div>

				{ preview && (
					// Admin gray as background so the notice reads as being in its real place.
					<div className="nc-preview-frame nc-border-0 nc-border-y nc-border-solid nc-border-line nc-px-6 nc-py-5">
						<NoticePreview entry={ preview } />
					</div>
				) }

				<div className="nc-flex nc-items-center nc-justify-end nc-gap-2 nc-px-6 nc-pb-6 nc-pt-5">
					<Button onClick={ onClose }>{ __( 'Cancel', 'sparkelevate-notice-control' ) }</Button>
					<Button variant={ variant } onClick={ onConfirm }>
						{ action }
					</Button>
				</div>
			</div>
		</div>
	);
}

/**
 * One row of the settings dialog.
 *
 * @param {Object} props          Props.
 * @param {string} props.title    Setting title.
 * @param {string} props.hint     Explanation below the title.
 * @param {*}      props.children Control.
 */
function SettingsRow( { title, hint, children } ) {
	return (
		<div className="nc-flex nc-items-start nc-justify-between nc-gap-6 nc-py-3.5">
			<div className="nc-min-w-0">
				<p className="nc-m-0 nc-text-[13px] nc-font-medium nc-leading-[18px] nc-text-ink">{ title }</p>
				<p className="nc-mb-0 nc-mt-0.5 nc-text-[11.5px] nc-leading-4 nc-text-zinc-500">{ hint }</p>
			</div>
			<div className="nc-shrink-0">{ children }</div>
		</div>
	);
}

/**
 * Native language names, as WordPress shows them; alphabetical.
 *
 * @return {Object} Locale => label map.
 */
function languageLabels() {
	return {
		auto: __( 'Automatic (WordPress language)', 'sparkelevate-notice-control' ),
		de_DE: 'Deutsch',
		en_US: 'English (United States)',
		es_ES: 'Español',
		fr_FR: 'Français',
		it_IT: 'Italiano',
		pt_BR: 'Português do Brasil',
	};
}

/**
 * The settings dialog.
 *
 * @param {Object}   props           Props.
 * @param {Object}   props.settings  Current settings.
 * @param {string[]} props.languages Available locales.
 * @param {boolean}  props.isAdmin   Whether the acting user is an admin.
 * @param {Function} props.onSave    Save handler receiving the draft.
 * @param {Function} props.onClose   Close handler.
 */
export function SettingsModal( { settings, languages, isAdmin, onSave, onClose } ) {
	useEscape( onClose );
	const [ draft, setDraft ] = useState( { ...settings } );
	const labels = languageLabels();

	return (
		<div
			className="nc-anim-fade-in nc-fixed nc-inset-0 nc-z-[99999] nc-flex nc-items-center nc-justify-center nc-bg-ink/40 nc-p-4 nc-font-sans wp-exclude-emoji"
			onClick={ onClose }
			role="presentation"
		>
			<div
				role="dialog"
				aria-modal="true"
				aria-label={ __( 'Settings', 'sparkelevate-notice-control' ) }
				className="nc-flex nc-max-h-[86vh] nc-w-full nc-max-w-[560px] nc-flex-col nc-overflow-hidden nc-rounded-2xl nc-border nc-border-solid nc-border-line nc-bg-white nc-shadow-[0_24px_70px_rgba(17,24,39,0.28)]"
				onClick={ ( event ) => event.stopPropagation() }
			>
				<div className="nc-flex nc-shrink-0 nc-items-start nc-justify-between nc-gap-4 nc-border-0 nc-border-b nc-border-solid nc-border-line nc-px-6 nc-py-4">
					<div>
						<h2 className="nc-m-0 nc-text-[16px] nc-font-semibold nc-tracking-tight nc-text-ink">
							{ __( 'Settings', 'sparkelevate-notice-control' ) }
						</h2>
						<p className="nc-m-0 nc-mt-0.5 nc-text-[12px] nc-text-zinc-500">
							{ __( 'Apply to your account on this website.', 'sparkelevate-notice-control' ) }
						</p>
					</div>
					<CloseIcon onClick={ onClose } />
				</div>

				<div className="nc-scrollbox nc-flex-1 nc-divide-y nc-divide-line nc-overflow-y-auto nc-px-6 nc-py-2">
					{ /* Only worth showing once a translation is installed —
					     otherwise the list holds nothing but English and the
					     automatic setting, which is the same thing twice. */ }
					{ languages.length > 2 && (
					<SettingsRow
						title={ __( 'Language', 'sparkelevate-notice-control' ) }
						hint={ __( 'Language of the plugin interface.', 'sparkelevate-notice-control' ) }
					>
						<select
							value={ draft.language }
							onChange={ ( event ) =>
								setDraft( ( current ) => ( { ...current, language: event.target.value } ) )
							}
							className="nc-w-[300px] nc-rounded-md nc-border nc-border-solid nc-border-line nc-bg-white nc-px-2.5 nc-py-1.5 nc-text-[12.5px] nc-text-ink focus:nc-border-kobalt focus:nc-outline-none focus:nc-ring-1 focus:nc-ring-kobalt"
						>
							{ languages.map( ( locale ) => (
								<option key={ locale } value={ locale }>
									{ labels[ locale ] || locale }
								</option>
							) ) }
						</select>
					</SettingsRow>
					) }

					{ isAdmin && (
						<SettingsRow
							title={ __( 'New snoozes apply to all users', 'sparkelevate-notice-control' ) }
							hint={ __(
								'Administrators only. Disabled by default — otherwise notices are silently hidden for other users as well.',
								'sparkelevate-notice-control'
							) }
						>
							<Toggle
								on={ draft.globalDefault }
								onChange={ ( on ) => setDraft( ( current ) => ( { ...current, globalDefault: on } ) ) }
								label={ __( 'New snoozes apply to all users', 'sparkelevate-notice-control' ) }
							/>
						</SettingsRow>
					) }
				</div>

				<div className="nc-flex nc-shrink-0 nc-items-center nc-justify-end nc-gap-2 nc-border-0 nc-border-t nc-border-solid nc-border-line nc-bg-surface nc-px-6 nc-py-3.5">
					<Button onClick={ onClose }>{ __( 'Cancel', 'sparkelevate-notice-control' ) }</Button>
					<Button variant="primary" icon={ IconCheck } onClick={ () => onSave( draft ) }>
						{ __( 'Save', 'sparkelevate-notice-control' ) }
					</Button>
				</div>
			</div>
		</div>
	);
}
