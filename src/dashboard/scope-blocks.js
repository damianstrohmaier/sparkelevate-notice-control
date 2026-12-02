/**
 * The combinable scope assignment: roles as a list, users via search.
 */
import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { searchUsers } from '../shared/api';
import { scrollIntoBox } from '../shared/components';
import { IconChevronDown, IconPlus, IconSearch, IconX } from '../shared/icons';

/**
 * One collapsible block of the assignment. Content comes as children —
 * a list for roles, a search for users.
 *
 * @param {Object}   props          Props.
 * @param {*}        props.icon     Icon component.
 * @param {string}   props.title    Block title.
 * @param {string}   props.hint     Text when nothing is selected.
 * @param {string[]} props.names    Names of the selected items.
 * @param {boolean}  props.open     Whether the block is expanded.
 * @param {Function} props.setOpen  Toggle handler.
 * @param {*}        props.children Block content.
 */
export function AssignBlock( { icon: Icon, title, hint, names, open, setOpen, children } ) {
	const active = names.length > 0;

	// When expanded, the content would sit below the dialog edge and the
	// user would have to scroll blindly to see what opened. The first
	// render is exempt: blocks with an existing selection start open and
	// the dialog should open at the top, not somewhere in the middle.
	const blockRef = useRef( null );
	const firstRun = useRef( true );

	useEffect( () => {
		if ( firstRun.current ) {
			firstRun.current = false;

			return;
		}

		if ( open ) {
			scrollIntoBox( blockRef.current );
		}
	}, [ open ] );

	return (
		<div
			ref={ blockRef }
			className={ `nc-overflow-hidden nc-rounded-lg nc-border nc-border-solid nc-transition ${
				active ? 'nc-border-kobalt nc-bg-kobaltSoft' : 'nc-border-line nc-bg-white'
			}` }
		>
			<button
				type="button"
				onClick={ () => setOpen( ! open ) }
				aria-expanded={ open }
				className="nc-flex nc-w-full nc-cursor-pointer nc-items-center nc-gap-3 nc-border-0 nc-bg-transparent nc-p-3 nc-text-left focus:nc-outline-none focus-visible:nc-ring-2 focus-visible:nc-ring-kobalt"
			>
				<span
					className={ `nc-flex nc-h-8 nc-w-8 nc-shrink-0 nc-items-center nc-justify-center nc-rounded-lg nc-transition ${
						active ? 'nc-bg-white nc-text-kobalt' : 'nc-bg-surfaceInfo nc-text-zinc-500'
					}` }
				>
					<Icon size={ 16 } />
				</span>
				<span className="nc-min-w-0 nc-flex-1">
					<span className="nc-block nc-text-[13px] nc-font-medium nc-leading-[18px] nc-text-ink">{ title }</span>
					<span
						className={ `nc-mt-0.5 nc-block nc-truncate nc-text-[11.5px] nc-leading-4 ${
							active ? 'nc-text-kobaltInk' : 'nc-text-zinc-500'
						}` }
					>
						{ active ? names.join( ', ' ) : hint }
					</span>
				</span>
				{ active && (
					<span className="nc-flex nc-h-5 nc-min-w-[20px] nc-shrink-0 nc-items-center nc-justify-center nc-rounded-full nc-bg-kobalt nc-px-1.5 nc-text-[11px] nc-font-semibold nc-tabular-nums nc-text-white">
						{ names.length }
					</span>
				) }
				<IconChevronDown
					size={ 16 }
					className={ `nc-shrink-0 nc-text-zinc-400 nc-transition-transform ${ open ? 'nc-rotate-180' : '' }` }
				/>
			</button>

			{ open && (
				<div className="nc-border-0 nc-border-t nc-border-solid nc-border-line nc-bg-white nc-px-3 nc-py-2.5">
					{ children }
				</div>
			) }
		</div>
	);
}

/**
 * Roles: a manageable amount, so a plain checkbox list.
 *
 * @param {Object}   props          Props.
 * @param {Array}    props.roles    Available roles ({id, name}).
 * @param {string[]} props.selected Selected role slugs.
 * @param {Function} props.onToggle Toggle handler.
 */
export function RoleList( { roles, selected, onToggle } ) {
	return roles.map( ( role ) => (
		<label
			key={ role.id }
			className="nc-flex nc-cursor-pointer nc-items-center nc-gap-2.5 nc-py-1.5 nc-text-[12.5px] nc-leading-[18px] nc-text-ink"
		>
			<input
				type="checkbox"
				checked={ selected.includes( role.id ) }
				onChange={ () => onToggle( role.id ) }
				className="nc-m-0 nc-h-4 nc-w-4 nc-shrink-0"
			/>
			{ role.name }
		</label>
	) );
}

/**
 * Users: there can be hundreds, so search instead of listing. The
 * search runs against the user database via the REST route.
 *
 * @param {Object}   props          Props.
 * @param {Array}    props.selected Selected users ({id, name}).
 * @param {Function} props.onAdd    Add handler receiving a user object.
 * @param {Function} props.onRemove Remove handler receiving a user ID.
 */
export function UserSearch( { selected, onAdd, onRemove } ) {
	const [ query, setQuery ] = useState( '' );
	const [ results, setResults ] = useState( [] );
	const [ searched, setSearched ] = useState( false );

	// Debounced remote search; outdated responses are ignored.
	useEffect( () => {
		const term = query.trim();

		if ( ! term ) {
			setResults( [] );
			setSearched( false );

			return undefined;
		}

		let cancelled = false;
		const timer = setTimeout( () => {
			searchUsers( term )
				.then( ( users ) => {
					if ( ! cancelled ) {
						setResults( users );
						setSearched( true );
					}
				} )
				.catch( () => {
					if ( ! cancelled ) {
						setResults( [] );
						setSearched( true );
					}
				} );
		}, 250 );

		return () => {
			cancelled = true;
			clearTimeout( timer );
		};
	}, [ query ] );

	const hits = results.filter( ( user ) => ! selected.some( ( pick ) => pick.id === user.id ) ).slice( 0, 6 );

	// The result list appears below the search field and thus often
	// outside the visible area — bring it into view on the first hit.
	const hitsRef = useRef( null );

	useEffect( () => {
		if ( hits.length ) {
			scrollIntoBox( hitsRef.current, 16, false );
		}
	}, [ query, hits.length ] );

	return (
		<div>
			{ selected.length > 0 && (
				<div className="nc-mb-2.5 nc-flex nc-flex-wrap nc-gap-1.5">
					{ selected.map( ( user ) => (
						<span
							key={ user.id }
							className="nc-flex nc-items-center nc-gap-1.5 nc-rounded-full nc-border nc-border-solid nc-border-kobaltLine nc-bg-kobaltSoft nc-py-1 nc-pl-2.5 nc-pr-1.5 nc-text-[12px] nc-text-kobaltInk"
						>
							{ /* User ID behind the name — with identically named
							     accounts the name alone is not unique. */ }
							{ user.name }
							<span className="nc-text-[10.5px] nc-tabular-nums nc-text-kobaltInk/50">#{ user.id }</span>
							<button
								type="button"
								onClick={ () => onRemove( user.id ) }
								aria-label={ `${ user.name } — ${ __( 'Remove', 'sparkelevate-notice-control' ) }` }
								className="nc-flex nc-h-4 nc-w-4 nc-cursor-pointer nc-items-center nc-justify-center nc-rounded-full nc-border-0 nc-bg-transparent nc-p-0 nc-text-kobalt nc-transition hover:nc-bg-white hover:nc-text-danger"
							>
								<IconX size={ 12 } />
							</button>
						</span>
					) ) }
				</div>
			) }

			<div className="nc-relative">
				<IconSearch
					size={ 15 }
					className="nc-pointer-events-none nc-absolute nc-right-2.5 nc-top-1/2 nc--translate-y-1/2 nc-text-zinc-400"
				/>
				<input
					type="search"
					value={ query }
					onChange={ ( event ) => setQuery( event.target.value ) }
					placeholder={ __( 'Search users — name, role or email', 'sparkelevate-notice-control' ) }
					className="nc-w-full nc-rounded-md nc-border nc-border-solid nc-border-line nc-bg-white nc-py-2 nc-pl-3 nc-pr-8 nc-text-[12.5px] nc-text-ink placeholder:nc-text-zinc-400 focus:nc-border-kobalt focus:nc-outline-none focus:nc-ring-1 focus:nc-ring-kobalt"
				/>
			</div>

			{ query.trim() &&
				searched &&
				( hits.length > 0 ? (
					<div ref={ hitsRef } className="nc-mt-1.5 nc-overflow-hidden nc-rounded-md nc-border nc-border-solid nc-border-line">
						{ hits.map( ( user ) => (
							<button
								key={ user.id }
								type="button"
								onClick={ () => {
									onAdd( user );
									setQuery( '' );
								} }
								className="nc-flex nc-w-full nc-cursor-pointer nc-items-center nc-gap-2.5 nc-border-0 nc-bg-transparent nc-px-2.5 nc-py-2 nc-text-left nc-transition hover:nc-bg-kobaltSoft"
							>
								<span className="nc-flex nc-h-6 nc-w-6 nc-shrink-0 nc-items-center nc-justify-center nc-rounded-full nc-bg-surfaceInfo nc-text-[11px] nc-font-semibold nc-text-zinc-500">
									{ user.name.slice( 0, 1 ) }
								</span>
								<span className="nc-min-w-0 nc-flex-1">
									<span className="nc-block nc-truncate nc-text-[12.5px] nc-leading-4 nc-text-ink">{ user.name }</span>
									<span className="nc-block nc-truncate nc-text-[11px] nc-leading-4 nc-text-zinc-400">
										{ user.role } · { user.email }
									</span>
								</span>
								<IconPlus size={ 14 } className="nc-shrink-0 nc-text-zinc-400" />
							</button>
						) ) }
					</div>
				) : (
					<p className="nc-mb-0 nc-mt-2 nc-text-[11.5px] nc-leading-4 nc-text-zinc-400">
						{ __( 'No user found.', 'sparkelevate-notice-control' ) }
					</p>
				) ) }
		</div>
	);
}
