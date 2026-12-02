/**
 * Generates the .po files for the languages that are translated in-house
 * (everything except German, which is maintained by hand).
 *
 * The translations aim to read naturally to a native speaker rather than
 * mirror the English sentence structure, and they follow the wording each
 * locale's WordPress uses: Ajustes / Réglages / Impostazioni / Configurações
 * for settings, perfil / rôle / ruolo / função for roles.
 *
 * Dev tooling only — not shipped with the plugin.
 * Usage: node bin/make-po.js
 */
const fs = require( 'fs' );
const path = require( 'path' );
const { DOMAIN, parsePo, poEscape } = require( './i18n-lib' );

const LOCALES = {
	es_ES: { name: 'Spanish', plurals: 'nplurals=2; plural=(n != 1);' },
	fr_FR: { name: 'French', plurals: 'nplurals=2; plural=(n > 1);' },
	it_IT: { name: 'Italian', plurals: 'nplurals=2; plural=(n != 1);' },
	pt_BR: { name: 'Brazilian Portuguese', plurals: 'nplurals=2; plural=(n > 1);' },
};

// Plural entries are arrays: [ singular, plural ].
const T = {
	'Unknown source': {
		es_ES: 'Origen desconocido',
		fr_FR: 'Source inconnue',
		it_IT: 'Origine sconosciuta',
		pt_BR: 'Origem desconhecida',
	},
	'This snoozed notice no longer exists.': {
		es_ES: 'Este aviso oculto ya no existe.',
		fr_FR: 'Cette notification masquée n’existe plus.',
		it_IT: 'Questo avviso nascosto non esiste più.',
		pt_BR: 'Este aviso oculto não existe mais.',
	},
	'This notice is protected and cannot be hidden.': {
		es_ES: 'Este aviso está protegido y no se puede ocultar.',
		fr_FR: 'Cette notification est protégée : elle ne peut pas être masquée.',
		it_IT: 'Questo avviso è protetto e non può essere nascosto.',
		pt_BR: 'Este aviso é protegido e não pode ser ocultado.',
	},
	'Please select at least one user or role.': {
		es_ES: 'Selecciona al menos un usuario o un perfil.',
		fr_FR: 'Sélectionnez au moins un utilisateur ou un rôle.',
		it_IT: 'Seleziona almeno un utente o un ruolo.',
		pt_BR: 'Selecione pelo menos um usuário ou uma função.',
	},
	'Only administrators may hide notices for other users.': {
		es_ES: 'Solo los administradores pueden ocultar avisos a otros usuarios.',
		fr_FR: 'Seuls les administrateurs peuvent masquer des notifications pour d’autres utilisateurs.',
		it_IT: 'Solo gli amministratori possono nascondere avvisi ad altri utenti.',
		pt_BR: 'Apenas administradores podem ocultar avisos para outros usuários.',
	},
	'The list of snoozed notices is full. Please restore some notices first.': {
		es_ES: 'La lista de avisos ocultos está llena. Vuelve a mostrar algunos antes de continuar.',
		fr_FR: 'La liste des notifications masquées est pleine. Réaffichez-en quelques-unes avant de continuer.',
		it_IT: 'L’elenco degli avvisi nascosti è pieno. Mostrane di nuovo qualcuno prima di continuare.',
		pt_BR: 'A lista de avisos ocultos está cheia. Exiba alguns novamente antes de continuar.',
	},
	Settings: {
		es_ES: 'Ajustes',
		fr_FR: 'Réglages',
		it_IT: 'Impostazioni',
		pt_BR: 'Configurações',
	},
	'Notice Control': {
		es_ES: 'Notice Control',
		fr_FR: 'Notice Control',
		it_IT: 'Notice Control',
		pt_BR: 'Notice Control',
	},
	'All users': {
		es_ES: 'Todos los usuarios',
		fr_FR: 'Tous les utilisateurs',
		it_IT: 'Tutti gli utenti',
		pt_BR: 'Todos os usuários',
	},
	'No selection': {
		es_ES: 'Sin selección',
		fr_FR: 'Aucune sélection',
		it_IT: 'Nessuna selezione',
		pt_BR: 'Nenhuma seleção',
	},
	Me: { es_ES: 'Yo', fr_FR: 'Moi', it_IT: 'Io', pt_BR: 'Eu' },
	'All users of this website': {
		es_ES: 'Todos los usuarios de esta web',
		fr_FR: 'Tous les utilisateurs de ce site',
		it_IT: 'Tutti gli utenti di questo sito',
		pt_BR: 'Todos os usuários deste site',
	},
	'No selection — the notice stays visible for all users': {
		es_ES: 'Sin selección: el aviso seguiría visible para todos',
		fr_FR: 'Aucune sélection : la notification resterait visible pour tout le monde',
		it_IT: 'Nessuna selezione: l’avviso resterebbe visibile a tutti',
		pt_BR: 'Nenhuma seleção: o aviso continuaria visível para todos',
	},
	'%s (you)': {
		es_ES: '%s (tú)',
		fr_FR: '%s (vous)',
		it_IT: '%s (tu)',
		pt_BR: '%s (você)',
	},
	'%d role': {
		es_ES: [ '%d perfil', '%d perfiles' ],
		fr_FR: [ '%d rôle', '%d rôles' ],
		it_IT: [ '%d ruolo', '%d ruoli' ],
		pt_BR: [ '%d função', '%d funções' ],
	},
	'%d user': {
		es_ES: [ '%d usuario', '%d usuarios' ],
		fr_FR: [ '%d utilisateur', '%d utilisateurs' ],
		it_IT: [ '%d utente', '%d utenti' ],
		pt_BR: [ '%d usuário', '%d usuários' ],
	},
	'Previous year': {
		es_ES: 'Año anterior',
		fr_FR: 'Année précédente',
		it_IT: 'Anno precedente',
		pt_BR: 'Ano anterior',
	},
	'Next year': {
		es_ES: 'Año siguiente',
		fr_FR: 'Année suivante',
		it_IT: 'Anno successivo',
		pt_BR: 'Próximo ano',
	},
	'Previous month': {
		es_ES: 'Mes anterior',
		fr_FR: 'Mois précédent',
		it_IT: 'Mese precedente',
		pt_BR: 'Mês anterior',
	},
	'Next month': {
		es_ES: 'Mes siguiente',
		fr_FR: 'Mois suivant',
		it_IT: 'Mese successivo',
		pt_BR: 'Próximo mês',
	},
	'Core and security notices are protected and cannot be hidden.': {
		es_ES: 'Los avisos del núcleo y los de seguridad están protegidos: no se pueden ocultar.',
		fr_FR: 'Les notifications du cœur et de sécurité sont protégées : elles ne peuvent pas être masquées.',
		it_IT: 'Gli avvisi del core e quelli di sicurezza sono protetti: non possono essere nascosti.',
		pt_BR: 'Avisos do núcleo e de segurança são protegidos: não podem ser ocultados.',
	},
	Protected: {
		es_ES: 'Protegido',
		fr_FR: 'Protégée',
		it_IT: 'Protetto',
		pt_BR: 'Protegido',
	},
	'Hide this notice': {
		es_ES: 'Ocultar este aviso',
		fr_FR: 'Masquer cette notification',
		it_IT: 'Nascondi questo avviso',
		pt_BR: 'Ocultar este aviso',
	},
	'Back to the options': {
		es_ES: 'Volver a las opciones',
		fr_FR: 'Retour aux options',
		it_IT: 'Torna alle opzioni',
		pt_BR: 'Voltar às opções',
	},
	'Until which day?': {
		es_ES: '¿Hasta qué día?',
		fr_FR: 'Jusqu’à quel jour ?',
		it_IT: 'Fino a che giorno?',
		pt_BR: 'Até que dia?',
	},
	'Hide for 7 days': {
		es_ES: 'Ocultar 7 días',
		fr_FR: 'Masquer pendant 7 jours',
		it_IT: 'Nascondi per 7 giorni',
		pt_BR: 'Ocultar por 7 dias',
	},
	'Reappears on %s': {
		es_ES: 'Reaparece el %s',
		fr_FR: 'Réapparaît le %s',
		it_IT: 'Riappare il %s',
		pt_BR: 'Reaparece em %s',
	},
	'Hide for 30 days': {
		es_ES: 'Ocultar 30 días',
		fr_FR: 'Masquer pendant 30 jours',
		it_IT: 'Nascondi per 30 giorni',
		pt_BR: 'Ocultar por 30 dias',
	},
	'Hide until a date': {
		es_ES: 'Ocultar hasta una fecha',
		fr_FR: 'Masquer jusqu’à une date',
		it_IT: 'Nascondi fino a una data',
		pt_BR: 'Ocultar até uma data',
	},
	'Choose an end date in the calendar': {
		es_ES: 'Elige la fecha final en el calendario',
		fr_FR: 'Choisissez la date de fin dans le calendrier',
		it_IT: 'Scegli la data finale nel calendario',
		pt_BR: 'Escolha a data final no calendário',
	},
	'Hide permanently': {
		es_ES: 'Ocultar para siempre',
		fr_FR: 'Masquer définitivement',
		it_IT: 'Nascondi per sempre',
		pt_BR: 'Ocultar para sempre',
	},
	'Stays hidden permanently': {
		es_ES: 'No volverá a aparecer',
		fr_FR: 'Ne réapparaîtra plus',
		it_IT: 'Non riapparirà più',
		pt_BR: 'Não aparecerá mais',
	},
	Cancel: {
		es_ES: 'Cancelar',
		fr_FR: 'Annuler',
		it_IT: 'Annulla',
		pt_BR: 'Cancelar',
	},
	'Applies to <strong>all users</strong> · <link>Settings</link>': {
		es_ES: 'Se aplica a <strong>todos los usuarios</strong> · <link>Ajustes</link>',
		fr_FR: 'S’applique à <strong>tous les utilisateurs</strong> · <link>Réglages</link>',
		it_IT: 'Vale per <strong>tutti gli utenti</strong> · <link>Impostazioni</link>',
		pt_BR: 'Vale para <strong>todos os usuários</strong> · <link>Configurações</link>',
	},
	'Applies <strong>only to you</strong> · <link>Settings</link>': {
		es_ES: 'Se aplica <strong>solo a ti</strong> · <link>Ajustes</link>',
		fr_FR: 'S’applique <strong>à vous seul</strong> · <link>Réglages</link>',
		it_IT: 'Vale <strong>solo per te</strong> · <link>Impostazioni</link>',
		pt_BR: 'Vale <strong>só para você</strong> · <link>Configurações</link>',
	},
	'Notice hidden permanently.': {
		es_ES: 'Aviso oculto para siempre.',
		fr_FR: 'Notification masquée définitivement.',
		it_IT: 'Avviso nascosto per sempre.',
		pt_BR: 'Aviso ocultado para sempre.',
	},
	'Notice hidden — it reappears in %d day.': {
		es_ES: [ 'Aviso oculto: reaparecerá dentro de %d día.', 'Aviso oculto: reaparecerá dentro de %d días.' ],
		fr_FR: [ 'Notification masquée : elle réapparaîtra dans %d jour.', 'Notification masquée : elle réapparaîtra dans %d jours.' ],
		it_IT: [ 'Avviso nascosto: riapparirà tra %d giorno.', 'Avviso nascosto: riapparirà tra %d giorni.' ],
		pt_BR: [ 'Aviso ocultado: reaparece em %d dia.', 'Aviso ocultado: reaparece em %d dias.' ],
	},
	'Applies to all users.': {
		es_ES: 'Se aplica a todos los usuarios.',
		fr_FR: 'S’applique à tous les utilisateurs.',
		it_IT: 'Vale per tutti gli utenti.',
		pt_BR: 'Vale para todos os usuários.',
	},
	'Applies only to you.': {
		es_ES: 'Se aplica solo a ti.',
		fr_FR: 'S’applique à vous seul.',
		it_IT: 'Vale solo per te.',
		pt_BR: 'Vale só para você.',
	},
	Undo: {
		es_ES: 'Deshacer',
		fr_FR: 'Annuler',
		it_IT: 'Annulla',
		pt_BR: 'Desfazer',
	},
	'The notice could not be hidden.': {
		es_ES: 'No se ha podido ocultar el aviso.',
		fr_FR: 'La notification n’a pas pu être masquée.',
		it_IT: 'Non è stato possibile nascondere l’avviso.',
		pt_BR: 'Não foi possível ocultar o aviso.',
	},
	Permanent: {
		es_ES: 'Permanente',
		fr_FR: 'Définitif',
		it_IT: 'Permanente',
		pt_BR: 'Permanente',
	},
	'😝 days': {
		es_ES: '😝 días',
		fr_FR: '😝 jours',
		it_IT: '😝 giorni',
		pt_BR: '😝 dias',
	},
	'View and edit the notice from %s': {
		es_ES: 'Ver y editar el aviso de %s',
		fr_FR: 'Voir et modifier la notification de %s',
		it_IT: 'Vedi e modifica l’avviso di %s',
		pt_BR: 'Ver e editar o aviso de %s',
	},
	'Hidden for: %s': {
		es_ES: 'Oculto para: %s',
		fr_FR: 'Masquée pour : %s',
		it_IT: 'Nascosto per: %s',
		pt_BR: 'Oculto para: %s',
	},
	Edit: {
		es_ES: 'Editar',
		fr_FR: 'Modifier',
		it_IT: 'Modifica',
		pt_BR: 'Editar',
	},
	'Show again': {
		es_ES: 'Volver a mostrar',
		fr_FR: 'Réafficher',
		it_IT: 'Mostra di nuovo',
		pt_BR: 'Exibir novamente',
	},
	'%d day': {
		es_ES: [ '%d día', '%d días' ],
		fr_FR: [ '%d jour', '%d jours' ],
		it_IT: [ '%d giorno', '%d giorni' ],
		pt_BR: [ '%d dia', '%d dias' ],
	},
	Remove: {
		es_ES: 'Quitar',
		fr_FR: 'Retirer',
		it_IT: 'Rimuovi',
		pt_BR: 'Remover',
	},
	'Search users — name, role or email': {
		es_ES: 'Buscar usuarios: nombre, perfil o correo',
		fr_FR: 'Rechercher un utilisateur : nom, rôle ou e-mail',
		it_IT: 'Cerca utenti: nome, ruolo o email',
		pt_BR: 'Buscar usuários: nome, função ou e-mail',
	},
	'No user found.': {
		es_ES: 'No se ha encontrado ningún usuario.',
		fr_FR: 'Aucun utilisateur trouvé.',
		it_IT: 'Nessun utente trovato.',
		pt_BR: 'Nenhum usuário encontrado.',
	},
	Close: {
		es_ES: 'Cerrar',
		fr_FR: 'Fermer',
		it_IT: 'Chiudi',
		pt_BR: 'Fechar',
	},
	'Edit %s': {
		es_ES: 'Editar %s',
		fr_FR: 'Modifier %s',
		it_IT: 'Modifica %s',
		pt_BR: 'Editar %s',
	},
	'Hidden notice': {
		es_ES: 'Aviso oculto',
		fr_FR: 'Notification masquée',
		it_IT: 'Avviso nascosto',
		pt_BR: 'Aviso oculto',
	},
	'Snooze duration': {
		es_ES: 'Duración',
		fr_FR: 'Durée du masquage',
		it_IT: 'Durata',
		pt_BR: 'Duração',
	},
	'7 days': {
		es_ES: '7 días',
		fr_FR: '7 jours',
		it_IT: '7 giorni',
		pt_BR: '7 dias',
	},
	'30 days': {
		es_ES: '30 días',
		fr_FR: '30 jours',
		it_IT: '30 giorni',
		pt_BR: '30 dias',
	},
	'Pick a date': {
		es_ES: 'Elegir fecha',
		fr_FR: 'Choisir une date',
		it_IT: 'Scegli una data',
		pt_BR: 'Escolher data',
	},
	'This notice stays hidden permanently.': {
		es_ES: 'Este aviso no volverá a aparecer.',
		fr_FR: 'Cette notification ne réapparaîtra plus.',
		it_IT: 'Questo avviso non riapparirà più.',
		pt_BR: 'Este aviso não aparecerá mais.',
	},
	'Hidden for': {
		es_ES: 'Oculto para',
		fr_FR: 'Masquée pour',
		it_IT: 'Nascosto per',
		pt_BR: 'Oculto para',
	},
	'The notice is hidden for all users of this website.': {
		es_ES: 'El aviso se oculta a todos los usuarios de esta web.',
		fr_FR: 'La notification est masquée pour tous les utilisateurs de ce site.',
		it_IT: 'L’avviso viene nascosto a tutti gli utenti di questo sito.',
		pt_BR: 'O aviso fica oculto para todos os usuários deste site.',
	},
	'Disabled: the audience is defined individually below.': {
		es_ES: 'Desactivado: abajo eliges a quién afecta.',
		fr_FR: 'Désactivé : vous choisissez ci-dessous qui est concerné.',
		it_IT: 'Disattivato: qui sotto scegli chi è interessato.',
		pt_BR: 'Desativado: você escolhe abaixo quem será afetado.',
	},
	'Hide for all users': {
		es_ES: 'Ocultar a todos los usuarios',
		fr_FR: 'Masquer pour tous les utilisateurs',
		it_IT: 'Nascondi a tutti gli utenti',
		pt_BR: 'Ocultar para todos os usuários',
	},
	Myself: {
		es_ES: 'Solo yo',
		fr_FR: 'Moi uniquement',
		it_IT: 'Solo io',
		pt_BR: 'Só eu',
	},
	'Specific roles': {
		es_ES: 'Perfiles concretos',
		fr_FR: 'Rôles spécifiques',
		it_IT: 'Ruoli specifici',
		pt_BR: 'Funções específicas',
	},
	'No role selected': {
		es_ES: 'Ningún perfil seleccionado',
		fr_FR: 'Aucun rôle sélectionné',
		it_IT: 'Nessun ruolo selezionato',
		pt_BR: 'Nenhuma função selecionada',
	},
	'Specific users': {
		es_ES: 'Usuarios concretos',
		fr_FR: 'Utilisateurs spécifiques',
		it_IT: 'Utenti specifici',
		pt_BR: 'Usuários específicos',
	},
	'No user selected': {
		es_ES: 'Ningún usuario seleccionado',
		fr_FR: 'Aucun utilisateur sélectionné',
		it_IT: 'Nessun utente selezionato',
		pt_BR: 'Nenhum usuário selecionado',
	},
	'No audience selected — the notice would stay visible for all users.': {
		es_ES: 'No has elegido a nadie: el aviso seguiría visible para todos.',
		fr_FR: 'Personne n’est sélectionné : la notification resterait visible pour tout le monde.',
		it_IT: 'Non hai scelto nessuno: l’avviso resterebbe visibile a tutti.',
		pt_BR: 'Ninguém foi selecionado: o aviso continuaria visível para todos.',
	},
	Save: {
		es_ES: 'Guardar',
		fr_FR: 'Enregistrer',
		it_IT: 'Salva',
		pt_BR: 'Salvar',
	},
	'Reappears on %1$s · %2$d day left.': {
		es_ES: [ 'Reaparece el %1$s · queda %2$d día.', 'Reaparece el %1$s · quedan %2$d días.' ],
		fr_FR: [ 'Réapparaît le %1$s · %2$d jour restant.', 'Réapparaît le %1$s · %2$d jours restants.' ],
		it_IT: [ 'Riappare il %1$s · manca %2$d giorno.', 'Riappare il %1$s · mancano %2$d giorni.' ],
		pt_BR: [ 'Reaparece em %1$s · falta %2$d dia.', 'Reaparece em %1$s · faltam %2$d dias.' ],
	},
	'Automatic (WordPress language)': {
		es_ES: 'Automático (idioma de WordPress)',
		fr_FR: 'Automatique (langue de WordPress)',
		it_IT: 'Automatico (lingua di WordPress)',
		pt_BR: 'Automático (idioma do WordPress)',
	},
	'Apply to your account on this website.': {
		es_ES: 'Se aplican a tu cuenta en esta web.',
		fr_FR: 'S’appliquent à votre compte sur ce site.',
		it_IT: 'Valgono per il tuo account su questo sito.',
		pt_BR: 'Valem para a sua conta neste site.',
	},
	Language: {
		es_ES: 'Idioma',
		fr_FR: 'Langue',
		it_IT: 'Lingua',
		pt_BR: 'Idioma',
	},
	'Language of the plugin interface.': {
		es_ES: 'Idioma de la interfaz del plugin.',
		fr_FR: 'Langue de l’interface de l’extension.',
		it_IT: 'Lingua dell’interfaccia del plugin.',
		pt_BR: 'Idioma da interface do plugin.',
	},
	'New snoozes apply to all users': {
		es_ES: 'Ocultar por defecto para todos los usuarios',
		fr_FR: 'Masquer par défaut pour tous les utilisateurs',
		it_IT: 'Nascondi in modo predefinito a tutti gli utenti',
		pt_BR: 'Ocultar por padrão para todos os usuários',
	},
	'Administrators only. Disabled by default — otherwise notices are silently hidden for other users as well.': {
		es_ES: 'Solo para administradores. Desactivado por defecto: de lo contrario, los avisos desaparecerían también para los demás sin que se enteren.',
		fr_FR: 'Réservé aux administrateurs. Désactivé par défaut : sinon, les notifications disparaîtraient aussi pour les autres sans qu’ils le sachent.',
		it_IT: 'Solo per gli amministratori. Disattivato di default: altrimenti gli avvisi sparirebbero anche per gli altri senza che se ne accorgano.',
		pt_BR: 'Apenas para administradores. Desativado por padrão: caso contrário, os avisos sumiriam também para os outros sem que percebam.',
	},
	'Help & support': {
		es_ES: 'Ayuda y soporte',
		fr_FR: 'Aide et assistance',
		it_IT: 'Aiuto e supporto',
		pt_BR: 'Ajuda e suporte',
	},
	'Frequently asked questions': {
		es_ES: 'Preguntas frecuentes',
		fr_FR: 'Questions fréquentes',
		it_IT: 'Domande frequenti',
		pt_BR: 'Perguntas frequentes',
	},
	'The questions that come up most, answered briefly.': {
		es_ES: 'Las dudas más habituales, resueltas en pocas líneas.',
		fr_FR: 'Les questions les plus courantes, en quelques lignes.',
		it_IT: 'Le domande più comuni, con risposte brevi.',
		pt_BR: 'As dúvidas mais comuns, respondidas em poucas linhas.',
	},
	'Support forum': {
		es_ES: 'Foro de soporte',
		fr_FR: 'Forum d’assistance',
		it_IT: 'Forum di supporto',
		pt_BR: 'Fórum de suporte',
	},
	'Help with questions. We usually reply within 24 hours.': {
		es_ES: '¿Tienes dudas? Solemos responder en menos de 24 horas.',
		fr_FR: 'Une question ? Nous répondons généralement sous 24 heures.',
		it_IT: 'Hai domande? Di solito rispondiamo entro 24 ore.',
		pt_BR: 'Tem dúvidas? Costumamos responder em até 24 horas.',
	},
	'Report a bug': {
		es_ES: 'Informar de un fallo',
		fr_FR: 'Signaler un bug',
		it_IT: 'Segnala un problema',
		pt_BR: 'Relatar um problema',
	},
	'Something not working right? Let us know.': {
		es_ES: '¿Algo no funciona como debería? Cuéntanoslo.',
		fr_FR: 'Quelque chose ne fonctionne pas comme prévu ? Dites-le-nous.',
		it_IT: 'Qualcosa non funziona come dovrebbe? Faccelo sapere.',
		pt_BR: 'Algo não está funcionando como deveria? Conte para a gente.',
	},
	'Enjoying Notice Control? Rate the plugin.': {
		es_ES: '¿Te gusta Notice Control? Valora el plugin.',
		fr_FR: 'Notice Control vous plaît ? Laissez un avis.',
		it_IT: 'Ti piace Notice Control? Lascia una recensione.',
		pt_BR: 'Está gostando do Notice Control? Avalie o plugin.',
	},
	'%d out of 5 stars': {
		es_ES: '%d de 5 estrellas',
		fr_FR: '%d étoiles sur 5',
		it_IT: '%d stelle su 5',
		pt_BR: '%d de 5 estrelas',
	},
	'on WordPress.org': {
		es_ES: 'en WordPress.org',
		fr_FR: 'sur WordPress.org',
		it_IT: 'su WordPress.org',
		pt_BR: 'no WordPress.org',
	},
	'Want to support me?': {
		es_ES: '¿Quieres apoyarme?',
		fr_FR: 'Envie de me soutenir ?',
		it_IT: 'Vuoi sostenermi?',
		pt_BR: 'Quer me apoiar?',
	},
	'☕ Buy me a coffee at <link>buymeacoffee.com</link>.': {
		es_ES: '☕ Invítame a un café en <link>buymeacoffee.com</link>.',
		fr_FR: '☕ Offrez-moi un café sur <link>buymeacoffee.com</link>.',
		it_IT: '☕ Offrimi un caffè su <link>buymeacoffee.com</link>.',
		pt_BR: '☕ Me pague um café no <link>buymeacoffee.com</link>.',
	},
	'Help and support': {
		es_ES: 'Ayuda y soporte',
		fr_FR: 'Aide et assistance',
		it_IT: 'Aiuto e supporto',
		pt_BR: 'Ajuda e suporte',
	},
	'Version %s': {
		es_ES: 'Versión %s',
		fr_FR: 'Version %s',
		it_IT: 'Versione %s',
		pt_BR: 'Versão %s',
	},
	'Crafted with ❤️ by Damian Strohmaier @ <link>SparkElevate</link>.': {
		es_ES: 'Hecho con ❤️ por Damian Strohmaier @ <link>SparkElevate</link>.',
		fr_FR: 'Conçu avec ❤️ par Damian Strohmaier @ <link>SparkElevate</link>.',
		it_IT: 'Realizzato con ❤️ da Damian Strohmaier @ <link>SparkElevate</link>.',
		pt_BR: 'Feito com ❤️ por Damian Strohmaier @ <link>SparkElevate</link>.',
	},
	'Something went wrong. Please try again.': {
		es_ES: 'Algo ha salido mal. Inténtalo de nuevo.',
		fr_FR: 'Une erreur est survenue. Réessayez.',
		it_IT: 'Qualcosa è andato storto. Riprova.',
		pt_BR: 'Algo deu errado. Tente novamente.',
	},
	'The notice from “%s” will be shown again.': {
		es_ES: 'El aviso de «%s» volverá a mostrarse.',
		fr_FR: 'La notification de « %s » sera de nouveau affichée.',
		it_IT: 'L’avviso di «%s» verrà mostrato di nuovo.',
		pt_BR: 'O aviso de “%s” será exibido novamente.',
	},
	'“%s” updated.': {
		es_ES: '«%s» actualizado.',
		fr_FR: '« %s » mis à jour.',
		it_IT: '«%s» aggiornato.',
		pt_BR: '“%s” atualizado.',
	},
	'Settings saved.': {
		es_ES: 'Ajustes guardados.',
		fr_FR: 'Réglages enregistrés.',
		it_IT: 'Impostazioni salvate.',
		pt_BR: 'Configurações salvas.',
	},
	All: {
		es_ES: 'Todos',
		fr_FR: 'Toutes',
		it_IT: 'Tutti',
		pt_BR: 'Todos',
	},
	Temporary: {
		es_ES: 'Temporal',
		fr_FR: 'Temporaire',
		it_IT: 'Temporaneo',
		pt_BR: 'Temporário',
	},
	'All hidden notices. Currently new snoozes are hidden <strong>for all users</strong> by default — but you can adjust this individually for every notice.': {
		es_ES: 'Todos los avisos ocultos. Ahora mismo los nuevos se ocultan <strong>para todos los usuarios</strong> por defecto, pero puedes ajustarlo aviso por aviso.',
		fr_FR: 'Toutes les notifications masquées. Actuellement, les nouvelles sont masquées <strong>pour tous les utilisateurs</strong> par défaut, mais vous pouvez l’ajuster au cas par cas.',
		it_IT: 'Tutti gli avvisi nascosti. Al momento i nuovi vengono nascosti <strong>a tutti gli utenti</strong> per impostazione predefinita, ma puoi regolarlo avviso per avviso.',
		pt_BR: 'Todos os avisos ocultos. No momento, os novos são ocultados <strong>para todos os usuários</strong> por padrão, mas você pode ajustar isso aviso por aviso.',
	},
	'All hidden notices. Currently new snoozes are hidden <strong>only for you</strong> by default — but you can adjust this individually for every notice.': {
		es_ES: 'Todos los avisos ocultos. Ahora mismo los nuevos se ocultan <strong>solo para ti</strong> por defecto, pero puedes ajustarlo aviso por aviso.',
		fr_FR: 'Toutes les notifications masquées. Actuellement, les nouvelles sont masquées <strong>pour vous seul</strong> par défaut, mais vous pouvez l’ajuster au cas par cas.',
		it_IT: 'Tutti gli avvisi nascosti. Al momento i nuovi vengono nascosti <strong>solo per te</strong> per impostazione predefinita, ma puoi regolarlo avviso per avviso.',
		pt_BR: 'Todos os avisos ocultos. No momento, os novos são ocultados <strong>só para você</strong> por padrão, mas você pode ajustar isso aviso por aviso.',
	},
	'Show all again': {
		es_ES: 'Volver a mostrar todos',
		fr_FR: 'Tout réafficher',
		it_IT: 'Mostra tutti di nuovo',
		pt_BR: 'Exibir todos novamente',
	},
	'No entry in this filter.': {
		es_ES: 'No hay nada en este filtro.',
		fr_FR: 'Aucun élément dans ce filtre.',
		it_IT: 'Nessun elemento in questo filtro.',
		pt_BR: 'Nada neste filtro.',
	},
	'No notices hidden.': {
		es_ES: 'No hay avisos ocultos.',
		fr_FR: 'Aucune notification masquée.',
		it_IT: 'Nessun avviso nascosto.',
		pt_BR: 'Nenhum aviso oculto.',
	},
	'Choose the “All” filter to show every hidden notice.': {
		es_ES: 'Elige el filtro «Todos» para ver todos los avisos ocultos.',
		fr_FR: 'Choisissez le filtre « Toutes » pour voir toutes les notifications masquées.',
		it_IT: 'Scegli il filtro «Tutti» per vedere tutti gli avvisi nascosti.',
		pt_BR: 'Escolha o filtro “Todos” para ver todos os avisos ocultos.',
	},
	'As soon as you hide a notice in the backend it appears here as a card — with remaining time and scope.': {
		es_ES: 'En cuanto ocultes un aviso en el escritorio, aparecerá aquí como tarjeta, con el tiempo restante y a quién afecta.',
		fr_FR: 'Dès que vous masquez une notification dans l’administration, elle apparaît ici sous forme de carte, avec le temps restant et les personnes concernées.',
		it_IT: 'Appena nascondi un avviso nella bacheca, compare qui come scheda, con il tempo rimanente e chi è interessato.',
		pt_BR: 'Assim que você ocultar um aviso no painel, ele aparece aqui como um cartão, com o tempo restante e quem é afetado.',
	},
	'Show “%s” again?': {
		es_ES: '¿Volver a mostrar «%s»?',
		fr_FR: 'Réafficher « %s » ?',
		it_IT: 'Mostrare di nuovo «%s»?',
		pt_BR: 'Exibir “%s” novamente?',
	},
	'The snooze will be lifted. This notice will then reappear in the backend:': {
		es_ES: 'Se cancelará el ocultamiento y este aviso volverá a aparecer en el escritorio:',
		fr_FR: 'Le masquage sera levé et cette notification réapparaîtra dans l’administration :',
		it_IT: 'L’avviso non sarà più nascosto e ricomparirà nella bacheca:',
		pt_BR: 'A ocultação será cancelada e este aviso voltará a aparecer no painel:',
	},
	'Show all notices again?': {
		es_ES: '¿Volver a mostrar todos los avisos?',
		fr_FR: 'Réafficher toutes les notifications ?',
		it_IT: 'Mostrare di nuovo tutti gli avvisi?',
		pt_BR: 'Exibir todos os avisos novamente?',
	},
	'%d notice will be shown again.': {
		es_ES: [ 'Se volverá a mostrar %d aviso.', 'Se volverán a mostrar %d avisos.' ],
		fr_FR: [ '%d notification sera de nouveau affichée.', '%d notifications seront de nouveau affichées.' ],
		it_IT: [ 'Verrà mostrato di nuovo %d avviso.', 'Verranno mostrati di nuovo %d avvisi.' ],
		pt_BR: [ '%d aviso será exibido novamente.', '%d avisos serão exibidos novamente.' ],
	},
	'The list will be emptied. %d notice reappears the next time the backend loads — including notices hidden for other roles or users.': {
		es_ES: [
			'Se vaciará la lista. %d aviso reaparecerá la próxima vez que cargues el escritorio, incluidos los ocultos para otros perfiles o usuarios.',
			'Se vaciará la lista. Los %d avisos reaparecerán la próxima vez que cargues el escritorio, incluidos los ocultos para otros perfiles o usuarios.',
		],
		fr_FR: [
			'La liste sera vidée. %d notification réapparaîtra au prochain chargement de l’administration, y compris celles masquées pour d’autres rôles ou utilisateurs.',
			'La liste sera vidée. Les %d notifications réapparaîtront au prochain chargement de l’administration, y compris celles masquées pour d’autres rôles ou utilisateurs.',
		],
		it_IT: [
			'L’elenco verrà svuotato. %d avviso ricomparirà al prossimo caricamento della bacheca, compresi quelli nascosti per altri ruoli o utenti.',
			'L’elenco verrà svuotato. Tutti i %d avvisi ricompariranno al prossimo caricamento della bacheca, compresi quelli nascosti per altri ruoli o utenti.',
		],
		pt_BR: [
			'A lista será esvaziada. %d aviso reaparece no próximo carregamento do painel, incluindo os que estão ocultos para outras funções ou usuários.',
			'A lista será esvaziada. Todos os %d avisos reaparecem no próximo carregamento do painel, incluindo os que estão ocultos para outras funções ou usuários.',
		],
	},
};

const root = path.resolve( __dirname, '..' );
const languagesDir = path.join( root, 'languages' );
const template = parsePo( fs.readFileSync( path.join( languagesDir, `${ DOMAIN }.pot` ), 'utf8' ) );

let failed = false;

for ( const [ locale, meta ] of Object.entries( LOCALES ) ) {
	const lines = [
		`# ${ meta.name } translation for Notice Control.`,
		'# Copyright (C) 2026 Damian Strohmaier',
		'# This file is distributed under the GPLv2 or later.',
		'msgid ""',
		'msgstr ""',
		'"Project-Id-Version: Notice Control 1.0.0\\n"',
		'"Report-Msgid-Bugs-To: https://wordpress.org/support/plugin/sparkelevate-notice-control\\n"',
		'"MIME-Version: 1.0\\n"',
		'"Content-Type: text/plain; charset=UTF-8\\n"',
		'"Content-Transfer-Encoding: 8bit\\n"',
		`"Language: ${ locale }\\n"`,
		`"Plural-Forms: ${ meta.plurals }\\n"`,
		'"X-Generator: sparkelevate-notice-control build tooling\\n"',
		'"X-Domain: sparkelevate-notice-control\\n"',
		'',
	];

	let missing = 0;

	for ( const entry of template ) {
		const translation = T[ entry.msgid ] && T[ entry.msgid ][ locale ];

		if ( ! translation ) {
			console.error( `  ${ locale }: missing translation for ${ JSON.stringify( entry.msgid ) }` );
			++missing;
			failed = true;
			continue;
		}

		lines.push( `msgid "${ poEscape( entry.msgid ) }"` );

		if ( entry.msgidPlural ) {
			const forms = Array.isArray( translation ) ? translation : [ translation, translation ];
			lines.push( `msgid_plural "${ poEscape( entry.msgidPlural ) }"` );
			lines.push( `msgstr[0] "${ poEscape( forms[ 0 ] ) }"` );
			lines.push( `msgstr[1] "${ poEscape( forms[ 1 ] ) }"` );
		} else {
			lines.push( `msgstr "${ poEscape( translation ) }"` );
		}

		lines.push( '' );
	}

	const target = path.join( languagesDir, `${ DOMAIN }-${ locale }.po` );
	fs.writeFileSync( target, lines.join( '\n' ), 'utf8' );
	console.log( `${ locale }: ${ template.length - missing }/${ template.length } translated → ${ path.basename( target ) }` );
}

if ( failed ) {
	process.exit( 1 );
}
