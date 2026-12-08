/* =========================================================
 * SAVOIRS — Contenus « pour apprendre » du site du club (v3.0) :
 * grands domaines, classements, vocabulaire, défauts du vin, service
 * et cave, histoire, et 🍽️ À table (accords plats, fromages, spécialités).
 * Culture générale écrite pour le club, sans prix (ils changent trop vite).
 * Liens : `region` = nom d'une fiche région (data/fiches.js), `pays` = id d'une
 * fiche pays (data/monde.js), `cepages` = ids de cépages.
 * ========================================================= */
window.LHVC_SITE = window.LHVC_SITE || {};

/* ---------- 🏰 Les grands domaines ---------- */
LHVC_SITE.DOMAINES = [
  // Bordeaux
  { id: 'lafite', nom: 'Château Lafite Rothschild', region: 'Bordeaux', lieu: 'Pauillac (Médoc)', style: 'rouge · cabernet-sauvignon dominant',
    faits: ['Premier grand cru classé en 1855 : c’est même le premier nommé du classement.', 'Propriété de la famille Rothschild (branche française) depuis 1868.'] },
  { id: 'latour', nom: 'Château Latour', region: 'Bordeaux', lieu: 'Pauillac (Médoc)', style: 'rouge · cabernet-sauvignon',
    faits: ['Premier grand cru classé en 1855.', 'Sa tour, vestige d’une forteresse de la guerre de Cent Ans, figure sur l’étiquette.', 'En 2012, il a quitté le système des ventes « en primeur » pour ne vendre ses vins qu’une fois prêts à boire.'] },
  { id: 'margaux', nom: 'Château Margaux', region: 'Bordeaux', lieu: 'Margaux (Médoc)', style: 'rouge élégant · cabernet-sauvignon',
    faits: ['Premier grand cru classé en 1855.', 'Son château néo-classique (1810) est surnommé « le Versailles du Médoc ».', 'Il produit aussi un blanc rare, le Pavillon blanc (sauvignon).'] },
  { id: 'hautbrion', nom: 'Château Haut-Brion', region: 'Bordeaux', lieu: 'Pessac-Léognan (Graves)', style: 'rouge et blanc',
    faits: ['Le seul château hors Médoc classé premier grand cru en 1855.', 'Cité dès 1663 par l’écrivain anglais Samuel Pepys : l’un des premiers « vins de marque » de l’histoire.'] },
  { id: 'mouton', nom: 'Château Mouton Rothschild', region: 'Bordeaux', lieu: 'Pauillac (Médoc)', style: 'rouge · cabernet-sauvignon',
    faits: ['Classé deuxième en 1855, promu premier grand cru en 1973 : la seule modification du classement des rouges.',
      'Depuis 1945, chaque millésime a une étiquette illustrée par un artiste : Miró, Chagall, Picasso, Warhol, Bacon…', 'Devise : « Premier je suis, second je fus, Mouton ne change. »'] },
  { id: 'yquem', nom: 'Château d’Yquem', region: 'Bordeaux', lieu: 'Sauternes', style: 'blanc liquoreux · sémillon, sauvignon',
    faits: ['Seul « premier cru supérieur » du classement de 1855.', 'Les vendangeurs repassent plusieurs fois dans les rangs pour cueillir les grains touchés par la pourriture noble, presque un par un.',
      'Les mauvaises années, il n’y a pas d’Yquem du tout (1992, par exemple).'], cepages: ['semillon', 'sauvignon'] },
  { id: 'petrus', nom: 'Pétrus', region: 'Bordeaux', lieu: 'Pomerol (rive droite)', style: 'rouge · merlot',
    faits: ['Presque 100 % merlot, sur une « boutonnière » d’argile bleue.', 'Pomerol n’a jamais eu de classement officiel : Pétrus n’est donc « classé » nulle part, et c’est pourtant l’un des vins les plus chers du monde.'], cepages: ['merlot'] },
  { id: 'chevalblanc', nom: 'Château Cheval Blanc', region: 'Bordeaux', lieu: 'Saint-Émilion (rive droite)', style: 'rouge · cabernet franc et merlot',
    faits: ['Rare grand vin où le cabernet franc domine.', 'Avec Ausone puis Angélus, il s’est retiré du classement de Saint-Émilion lors de la révision de 2022, en désaccord avec ses critères.'], cepages: ['cabernet-franc', 'merlot'] },
  // Bourgogne
  { id: 'drc', nom: 'Domaine de la Romanée-Conti', region: 'Bourgogne', lieu: 'Vosne-Romanée (Côte de Nuits)', style: 'rouge · pinot noir',
    faits: ['Possède seul la Romanée-Conti, un grand cru d’à peine 1,8 hectare, et La Tâche.', 'Le prince de Conti l’avait acquis en 1760 en l’emportant sur Madame de Pompadour.', 'Souvent cité comme le vin le plus cher du monde.'], cepages: ['pinot-noir'] },
  { id: 'vougeot', nom: 'Clos de Vougeot', region: 'Bourgogne', lieu: 'Vougeot (Côte de Nuits)', style: 'rouge · pinot noir · grand cru',
    faits: ['Fondé au XIIe siècle par les moines de l’abbaye de Cîteaux, entouré de murs depuis le XIVe siècle.',
      'Environ 50 hectares partagés aujourd’hui entre quelque 80 propriétaires : le même grand cru peut donc être très différent d’une bouteille à l’autre.',
      'Le château accueille la Confrérie des Chevaliers du Tastevin.'], cepages: ['pinot-noir'] },
  { id: 'hospices', nom: 'Hospices de Beaune', region: 'Bourgogne', lieu: 'Beaune', style: 'rouges et blancs, grands vignobles légués',
    faits: ['Hôpital fondé en 1443, célèbre pour ses toits de tuiles vernissées.', 'Ses vignes, léguées par des donateurs au fil des siècles, sont vendues aux enchères chaque troisième dimanche de novembre, depuis 1859 : la plus célèbre vente de charité du monde du vin.'] },
  // Champagne
  { id: 'domperignon', nom: 'Dom Pérignon', region: null, pays: 'champagne', lieu: 'Hautvillers (Champagne)', style: 'champagne millésimé (maison Moët & Chandon)',
    faits: ['Nommé d’après un moine bénédictin de l’abbaye d’Hautvillers, mort en 1715.', 'Il n’a pas « inventé » le champagne (c’est une légende), mais il a beaucoup amélioré l’assemblage et la qualité des vins.'] },
  { id: 'clicquot', nom: 'Veuve Clicquot', region: null, pays: 'champagne', lieu: 'Reims', style: 'champagne',
    faits: ['Barbe-Nicole Ponsardin, veuve à 27 ans, a dirigé la maison au début du XIXe siècle : une des premières grandes cheffes d’entreprise.', 'On lui doit la table de remuage, qui rend le champagne limpide, et le premier champagne rosé d’assemblage (1818).'] },
  { id: 'ruinart', nom: 'Ruinart', region: null, pays: 'champagne', lieu: 'Reims', style: 'champagne, réputé pour le chardonnay',
    faits: ['Fondée en 1729 : la plus ancienne maison de champagne encore en activité.', 'Ses caves sont d’anciennes carrières de craie gallo-romaines, les « crayères », classées à l’UNESCO avec les coteaux de Champagne.'] },
  { id: 'krug', nom: 'Krug', region: null, pays: 'champagne', lieu: 'Reims', style: 'champagne de prestige',
    faits: ['Fondée en 1843 par Joseph Krug.', 'Sa cuvée phare assemble plus de cent vins de nombreuses années différentes : l’opposé d’un millésime.'] },
  // Rhône
  { id: 'guigal', nom: 'E. Guigal', region: 'Rhône', lieu: 'Ampuis (Côte-Rôtie)', style: 'rouge · syrah',
    faits: ['A rendu célèbre la Côte-Rôtie avec trois parcelles surnommées « les La La » : La Mouline, La Landonne et La Turque.'], cepages: ['syrah', 'viognier'] },
  { id: 'chapoutier', nom: 'M. Chapoutier', region: 'Rhône', lieu: 'Tain-l’Hermitage', style: 'rouges et blancs de l’Hermitage',
    faits: ['Depuis 1996, ses étiquettes sont aussi écrites en braille.', 'Pionnier de la biodynamie dans la vallée du Rhône.'] },
  { id: 'beaucastel', nom: 'Château de Beaucastel', region: 'Rhône', lieu: 'Châteauneuf-du-Pape', style: 'rouge et blanc',
    faits: ['Utilise les treize cépages historiques autorisés à Châteauneuf-du-Pape, avec une forte part de mourvèdre.'], cepages: ['mourvedre', 'grenache', 'roussanne'] },
  { id: 'rayas', nom: 'Château Rayas', region: 'Rhône', lieu: 'Châteauneuf-du-Pape', style: 'rouge · grenache',
    faits: ['Un châteauneuf presque 100 % grenache, sur des sables : le contre-pied des vins puissants de l’appellation.', 'Discret à l’extrême : pas de site, pas de pancarte.'], cepages: ['grenache'] },
  // Provence (chez nous !)
  { id: 'tempier', nom: 'Domaine Tempier', region: 'Provence', lieu: 'Le Plan-du-Castellet (Bandol)', style: 'rouge et rosé · mourvèdre',
    faits: ['La famille Peyraud a joué un rôle clé dans la naissance de l’appellation Bandol (1941) et la remise en valeur du mourvèdre.',
      'Lulu Peyraud, la maîtresse de maison, a inspiré des générations de cuisiniers avec sa cuisine provençale.'], cepages: ['mourvedre'] },
  { id: 'simone', nom: 'Château Simone', region: 'Provence', lieu: 'Meyreuil, près d’Aix (Palette)', style: 'rouge, blanc et rosé',
    faits: ['Le domaine phare de Palette, l’une des plus petites appellations de Provence.', 'Ses vieilles caves ont été creusées par des moines au XVIe siècle.'] },
  // Loire, Alsace, Jura, Languedoc
  { id: 'coulee', nom: 'Coulée de Serrant (Nicolas Joly)', region: 'Loire', lieu: 'Savennières (Anjou)', style: 'blanc · chenin',
    faits: ['Vignoble planté par des moines au XIIe siècle, qui forme une appellation à lui tout seul.', 'Nicolas Joly est l’une des grandes voix de la biodynamie dans le monde.'], cepages: ['chenin'] },
  { id: 'huet', nom: 'Domaine Huet', region: 'Loire', lieu: 'Vouvray', style: 'blancs · chenin, du sec au moelleux',
    faits: ['Une référence du chenin, capable de vieillir des dizaines d’années.'], cepages: ['chenin'] },
  { id: 'trimbach', nom: 'Trimbach', region: 'Alsace', lieu: 'Ribeauvillé', style: 'blancs secs · riesling',
    faits: ['Maison familiale depuis le XVIIe siècle.', 'Son Clos Sainte-Hune est souvent cité parmi les plus grands rieslings du monde.'], cepages: ['riesling'] },
  { id: 'chalon', nom: 'Château-Chalon', region: 'Jura-Savoie', lieu: 'Château-Chalon (Jura)', style: 'vin jaune · savagnin',
    faits: ['Un village et une appellation qui ne produisent que du vin jaune, vieilli plus de six ans sous un voile de levures.', 'Il se vend en clavelin de 62 cl : ce qui reste d’un litre après ce long vieillissement.'], cepages: ['savagnin'] },
  { id: 'daumas', nom: 'Mas de Daumas Gassac', region: 'Languedoc', lieu: 'Aniane (Hérault)', style: 'rouge et blanc',
    faits: ['Premier millésime en 1978, en simple « vin de pays » : il a prouvé que le Languedoc pouvait faire de grands vins.', 'On l’a surnommé « le grand cru du Languedoc », bien avant que la région soit à la mode.'] },
  // Italie, Espagne, Portugal, Allemagne
  { id: 'sassicaia', nom: 'Sassicaia (Tenuta San Guido)', region: 'Italie', lieu: 'Bolgheri (Toscane)', style: 'rouge · cabernet-sauvignon',
    faits: ['Le premier des « Super Toscans » : des vins à la bordelaise, faits hors des règles d’appellation (premier millésime commercialisé : 1968).', 'Il a aujourd’hui sa propre appellation, Bolgheri Sassicaia.'], cepages: ['cabernet-sauvignon', 'cabernet-franc'] },
  { id: 'biondi', nom: 'Biondi-Santi', region: 'Italie', lieu: 'Montalcino (Toscane)', style: 'rouge · sangiovese',
    faits: ['La famille qui a créé le Brunello di Montalcino au XIXe siècle, avec une sélection de sangiovese.'], cepages: ['sangiovese'] },
  { id: 'gaja', nom: 'Gaja', region: 'Italie', lieu: 'Barbaresco (Piémont)', style: 'rouge · nebbiolo',
    faits: ['Angelo Gaja a fait connaître le Barbaresco dans le monde entier à partir des années 1960.'], cepages: ['nebbiolo'] },
  { id: 'vegasicilia', nom: 'Vega Sicilia', pays: 'espagne', lieu: 'Ribera del Duero', style: 'rouge · tempranillo',
    faits: ['Son vin « Único » est élevé pendant une dizaine d’années avant de sortir : un mythe espagnol.'], cepages: ['tempranillo'] },
  { id: 'riscal', nom: 'Marqués de Riscal', pays: 'espagne', lieu: 'Elciego (Rioja)', style: 'rouge · tempranillo',
    faits: ['L’une des plus anciennes maisons de la Rioja (1858), qui y a importé les méthodes bordelaises.', 'Son hôtel aux rubans de titane colorés a été dessiné par l’architecte Frank Gehry.'], cepages: ['tempranillo'] },
  { id: 'noval', nom: 'Quinta do Noval', pays: 'portugal', lieu: 'Douro', style: 'porto',
    faits: ['Sa cuvée « Nacional » vient d’une parcelle de vignes jamais greffées, qui ont survécu au phylloxéra.'], cepages: ['touriga'] },
  { id: 'egonmuller', nom: 'Egon Müller', pays: 'allemagne', lieu: 'Sarre (Moselle)', style: 'blanc · riesling',
    faits: ['Son Scharzhofberger est l’un des rieslings les plus recherchés au monde, surtout en version douce.'], cepages: ['riesling'] },
  // Nouveau Monde
  { id: 'montelena', nom: 'Chateau Montelena', pays: 'usa', lieu: 'Calistoga (Napa Valley)', style: 'blanc · chardonnay',
    faits: ['Son chardonnay 1973 a battu les grands bourgognes blancs, à l’aveugle, au « Jugement de Paris » de 1976.'], cepages: ['chardonnay'] },
  { id: 'opus', nom: 'Opus One', pays: 'usa', lieu: 'Oakville (Napa Valley)', style: 'rouge · assemblage bordelais',
    faits: ['Né en 1979 de l’association de Robert Mondavi et du baron Philippe de Rothschild (Mouton) : la Californie et Bordeaux dans la même bouteille.'], cepages: ['cabernet-sauvignon'] },
  { id: 'grange', nom: 'Penfolds Grange', pays: 'australie', lieu: 'Australie-Méridionale', style: 'rouge · shiraz',
    faits: ['Créé en 1951 par Max Schubert après un voyage à Bordeaux ; ses patrons lui avaient d’abord demandé d’arrêter, le jugeant invendable.', 'C’est devenu le vin le plus célèbre d’Australie.'], cepages: ['syrah'] },
  { id: 'cloudybay', nom: 'Cloudy Bay', pays: 'nz', lieu: 'Marlborough', style: 'blanc · sauvignon',
    faits: ['Son premier sauvignon (1985) a fait découvrir au monde le style néo-zélandais : fruit de la passion et herbe coupée.'], cepages: ['sauvignon'] },
  { id: 'catena', nom: 'Catena Zapata', pays: 'argentine', lieu: 'Mendoza', style: 'rouge · malbec',
    faits: ['Pionnier des vignes en très haute altitude, et grand artisan de la réputation mondiale du malbec argentin.'], cepages: ['malbec'] },
  { id: 'almaviva', nom: 'Almaviva', pays: 'chili', lieu: 'Puente Alto (Maipo)', style: 'rouge · cabernet-sauvignon, carménère',
    faits: ['Alliance chilienne et bordelaise (Concha y Toro et Baron Philippe de Rothschild), premier millésime en 1996.'], cepages: ['cabernet-sauvignon', 'carmenere'] },
  { id: 'musar', nom: 'Château Musar', pays: 'liban', lieu: 'Bekaa', style: 'rouge et blanc, de longue garde',
    faits: ['Serge Hochar a continué à faire du vin pendant toute la guerre civile libanaise, en traversant parfois les lignes de front pour vendanger.'] },
  { id: 'kleinconstantia', nom: 'Klein Constantia', pays: 'afriquesud', lieu: 'Constantia (Le Cap)', style: 'blanc doux · muscat',
    faits: ['A fait renaître le « Vin de Constance », le liquoreux qui faisait rêver les cours d’Europe au XVIIIe siècle.'], cepages: ['muscat'] },
];

/* ---------- 🏅 Les classements ---------- */
LHVC_SITE.CLASSEMENTS = [
  { titre: '🏰 Bordeaux 1855', txt: 'Demandé par Napoléon III pour l’Exposition universelle de Paris, établi d’après les prix de vente de l’époque. Rouges du Médoc (et Haut-Brion) répartis en cinq niveaux : premiers à cinquièmes grands crus classés. Une seule modification depuis : Mouton Rothschild promu premier en 1973. Les liquoreux de Sauternes et Barsac ont leur propre classement, avec Yquem seul « premier cru supérieur ».' },
  { titre: '⛪ Saint-Émilion', txt: 'Créé en 1955 et révisé environ tous les dix ans, contrairement à 1855 qui est figé. Niveaux : premiers grands crus classés « A » et « B », puis grands crus classés. Attention : « Saint-Émilion grand cru » sur une étiquette est une appellation, pas un classement !' },
  { titre: '🍇 La pyramide de Bourgogne', txt: 'De la base au sommet : appellations régionales (Bourgogne), villages (Gevrey-Chambertin…), premiers crus (le village + le nom de la parcelle) et 33 grands crus, dont le nom seul suffit sur l’étiquette (Montrachet, Chambertin, Clos de Vougeot…). En Bourgogne, on classe des parcelles, pas des domaines.' },
  { titre: '🗺️ Les climats de Bourgogne', txt: 'Un « climat », ici, c’est une parcelle de vigne précisément délimitée, avec son nom et sa personnalité. Il y en a plus d’un millier, inscrits au patrimoine mondial de l’UNESCO depuis 2015.' },
  { titre: '🥨 Les grands crus d’Alsace', txt: '51 lieux-dits classés grands crus, réservés presque uniquement à quatre cépages : riesling, gewurztraminer, pinot gris et muscat.' },
  { titre: '🍾 L’échelle des crus de Champagne', txt: 'Ce sont les villages qui sont classés : 17 communes « grand cru » (Aÿ, Cramant, Bouzy, Le Mesnil-sur-Oger…) et une quarantaine de « premiers crus ».' },
  { titre: '🍒 Les dix crus du Beaujolais', txt: 'Brouilly, Chénas, Chiroubles, Côte de Brouilly, Fleurie, Juliénas, Morgon, Moulin-à-Vent, Régnié et Saint-Amour. Des gamays bien plus sérieux que le beaujolais nouveau, et souvent à prix doux.' },
  { titre: '🇮🇹 DOCG, DOC, IGT', txt: 'L’équivalent italien de nos appellations : DOCG (le niveau le plus contrôlé, bande de papier sur le col), DOC, puis IGT (comme nos IGP). Certains des plus grands vins italiens, les Super Toscans, sont nés en simple vin de table.' },
];

/* ---------- 🗣️ Le vocabulaire ---------- */
LHVC_SITE.GLOSSAIRE = [
  ['Robe', 'La couleur et l’aspect du vin dans le verre.'],
  ['Larmes (ou jambes)', 'Les coulures sur la paroi du verre. Elles indiquent surtout l’alcool et le sucre, pas la qualité.'],
  ['Nez', 'Les arômes qu’on sent. « Premier nez » : sans remuer le verre ; « second nez » : après l’avoir fait tourner.'],
  ['Attaque', 'La première impression en bouche.'],
  ['Finale', 'Ce qui reste en bouche une fois le vin avalé (ou recraché).'],
  ['Longueur', 'Le temps pendant lequel les arômes persistent après la gorgée. Se compte en « caudalies » : une caudalie = une seconde.'],
  ['Tanins', 'Substances venues des peaux, des pépins et du bois, qui assèchent la bouche (comme un thé trop infusé). Surtout dans les rouges.'],
  ['Astringent', 'Qui râpe et assèche la bouche : des tanins rugueux.'],
  ['Charpenté', 'Rouge à la structure solide, avec des tanins bien présents.'],
  ['Souple', 'Aux tanins doux, facile à boire.'],
  ['Gouleyant', 'Léger, fruité, qui se boit tout seul.'],
  ['Rond', 'Sans angle : peu acide, doux en bouche.'],
  ['Gras', 'Qui donne une sensation d’épaisseur, presque huileuse (alcool, glycérol).'],
  ['Vif / nerveux', 'Avec une acidité bien marquée et rafraîchissante.'],
  ['Minéral', 'Mot à la mode pour des vins qui évoquent la pierre, la craie, le silex ou le salin.'],
  ['Boisé', 'Qui sent le bois : vanille, toasté, grillé. Vient de l’élevage en fût.'],
  ['Barrique', 'Fût de chêne de 225 litres (le format bordelais) ; la « pièce » bourguignonne fait 228 litres.'],
  ['Élevage', 'La période entre la fin de la fermentation et la mise en bouteille : en cuve, en fût, en jarre…'],
  ['Assemblage', 'Mélange de plusieurs cépages, parcelles ou années. La règle à Bordeaux, en Champagne ou à Châteauneuf.'],
  ['Cuvée', 'Un vin particulier d’un domaine, ou le contenu d’une cuve.'],
  ['Terroir', 'Tout ce qui fait le caractère d’un lieu : sol, climat, exposition… et savoir-faire humain.'],
  ['Cru', 'Vin d’un lieu précis et réputé. « Grand cru » et « premier cru » ont un sens différent selon les régions.'],
  ['Clos', 'Vignoble entouré de murs.'],
  ['Monopole', 'Vignoble (souvent un climat de Bourgogne) qui appartient à un seul propriétaire.'],
  ['Négociant', 'Maison qui achète des raisins ou des vins pour les élever et les vendre sous son nom.'],
  ['Vigneron récoltant', 'Producteur qui cultive ses vignes et fait son vin lui-même.'],
  ['Primeur', 'À Bordeaux : vente des grands vins avant leur mise en bouteille. Ailleurs : vin vendu très jeune (beaujolais nouveau).'],
  ['Millésime', 'L’année de la vendange.'],
  ['Sulfites', 'Le soufre, utilisé depuis l’Antiquité pour protéger le vin. Mention obligatoire sur l’étiquette.'],
  ['Vin nature', 'Vin fait sans intrants ou presque, avec peu ou pas de soufre ajouté. Pas encore de définition légale stricte, mais un label « Vin méthode nature » existe depuis 2020.'],
  ['Fermentation malolactique', '2e fermentation qui transforme l’acide malique (pomme verte) en acide lactique, plus doux. Donne parfois un goût beurré.'],
  ['Chaptalisation', 'Ajout de sucre au moût pour monter le degré. Encadrée, et interdite dans certaines régions.'],
  ['Pourriture noble (botrytis)', 'Champignon qui, par temps humide le matin et sec l’après-midi, concentre le sucre des raisins : la base des grands liquoreux.'],
  ['Passerillage', 'Raisins séchés (sur la vigne ou sur des claies) pour concentrer le sucre : vin de paille du Jura, jurançon moelleux…'],
  ['Mutage', 'Ajout d’alcool pendant la fermentation pour l’arrêter et garder du sucre : porto, banyuls, muscat de Rivesaltes.'],
  ['Macération carbonique', 'Raisins entiers fermentés sous gaz carbonique : vins très fruités (banane, bonbon), typique du Beaujolais.'],
  ['Vin de garde', 'Vin qui gagne à vieillir plusieurs années, voire des décennies.'],
  ['Magnum', 'Bouteille de 1,5 litre (deux bouteilles). Le vin y vieillit plus lentement et mieux.'],
  ['Les grands formats', 'En Champagne et en Bourgogne : Jéroboam 3 l · Réhoboam 4,5 l · Mathusalem 6 l · Salmanazar 9 l · Balthazar 12 l · Nabuchodonosor 15 l (noms de rois et de personnages bibliques).'],
  ['Clavelin, pot, fillette', 'Clavelin : 62 cl, la bouteille du vin jaune. Pot lyonnais : 46 cl, au bistrot. Fillette : petite bouteille de 37,5 cl.'],
];

/* ---------- 🤢 Les défauts du vin ---------- */
LHVC_SITE.DEFAUTS = [
  { nom: '🍄 Bouchonné', signe: 'Odeur de carton mouillé, de cave humide, de champignon. Le fruit a disparu.', cause: 'Une molécule (le TCA) venue le plus souvent du bouchon.', quoi: 'Rien à faire : on rapporte la bouteille, le vin est perdu. Ce n’est pas la faute du vigneron.' },
  { nom: '🍎 Oxydé', signe: 'Couleur brunie (rouge tuilé, blanc doré foncé), odeur de pomme blette ou de noix, fruit fatigué.', cause: 'Trop d’air : bouteille trop vieille, mal bouchée, ou ouverte depuis trop longtemps.', quoi: 'Pas dangereux, mais fané. Attention : le vin jaune et certains xérès ont ce goût exprès.' },
  { nom: '🥚 Réduit', signe: 'Odeur d’œuf, d’allumette, de caoutchouc à l’ouverture.', cause: 'Le vin a manqué d’air dans la bouteille.', quoi: 'Souvent ça passe : carafer ou faire tourner le verre quelques minutes.' },
  { nom: '🧪 Volatile (piqué)', signe: 'Odeur de vinaigre, de colle ou de vernis à ongles.', cause: 'Trop d’acidité volatile, due à des bactéries.', quoi: 'Un peu peut donner du relief ; beaucoup, c’est un défaut.' },
  { nom: '🐴 Brett', signe: 'Odeur d’écurie, de sueur de cheval, de pansement.', cause: 'Une levure (Brettanomyces), souvent dans les vieux fûts.', quoi: 'Certains aiment un peu, beaucoup trouvent ça désagréable.' },
  { nom: '💎 Cristaux au fond', signe: 'Petits cristaux blancs ou rougeâtres, sous le bouchon ou au fond.', cause: 'Du tartre naturel du raisin qui a cristallisé au froid.', quoi: 'PAS un défaut : c’est inoffensif et souvent le signe d’un vin peu traité.' },
  { nom: '🫧 Petites bulles dans un vin tranquille', signe: 'Le vin picote un peu.', cause: 'Un reste de gaz carbonique, souvent volontaire (pour la fraîcheur) dans les vins nature ou les blancs jeunes.', quoi: 'Secouer doucement la bouteille fermée, ou carafer.' },
];

/* ---------- 🍷 Service et cave ---------- */
LHVC_SITE.SERVICE = [
  { titre: '🔢 Dans quel ordre servir ?', txt: 'Le blanc avant le rouge, le léger avant le puissant, le sec avant le doux, le jeune avant le vieux. Exception : un liquoreux peut ouvrir le repas avec le foie gras.' },
  { titre: '🫗 Carafer ou décanter ?', txt: 'Carafer : verser un vin jeune dans une carafe pour l’aérer et l’ouvrir (rouges puissants, et même certains blancs). Décanter : séparer délicatement un vieux vin de son dépôt, juste avant de servir : un vieux vin est fragile.' },
  { titre: '🍾 Ouvrir un champagne sans risque', txt: 'Bouteille bien fraîche, inclinée à 45° et jamais vers quelqu’un. Pouce sur le bouchon, on retire le muselet, puis on tourne la BOUTEILLE (pas le bouchon) : il doit sortir avec un soupir, pas une détonation.' },
  { titre: '⏳ Une bouteille ouverte, ça tient combien ?', txt: 'Rebouchée et au réfrigérateur (même le rouge) : 2 à 3 jours pour un blanc ou un rosé, 3 à 5 jours pour un rouge, un ou deux jours pour des bulles avec un bouchon spécial. Les vins mutés et les vins jaunes tiennent des semaines.' },
  { titre: '🏚️ La cave idéale', txt: 'Environ 12 °C, toujours la même température, dans le noir, au calme (sans vibrations), assez humide (70 %). Bouteilles couchées si elles ont un bouchon en liège, pour qu’il reste humide. Pas de cave ? Un placard au nord, loin du four et du chauffage.' },
  { titre: '⌛ Garder ou boire ?', txt: 'La grande majorité des vins se boivent dans les 2 à 3 ans. Seuls certains vins (grands rouges tanniques, liquoreux, rieslings, chenins…) gagnent à attendre. Dans le doute : boire plutôt trop tôt que trop tard.' },
  { titre: '🧊 Rafraîchir vite', txt: 'Un seau avec de l’eau, de la glace et une poignée de sel : 15 minutes suffisent. Le congélateur, c’est 30 minutes maximum… et une alarme pour ne pas oublier la bouteille.' },
  { titre: '🌡️ Les bonnes températures', txt: 'Bulles et blancs vifs : 8-10 °C. Grands blancs : 10-12 °C. Rosés : 8-10 °C. Rouges légers : 14-15 °C. Rouges puissants : 16-17 °C. Un vin trop chaud paraît lourd et alcoolisé, trop froid il perd ses arômes.' },
];

/* ---------- 📜 Une histoire du vin ---------- */
LHVC_SITE.HISTOIRE = [
  ['vers −6000', 'Premières traces de vinification connues, en Géorgie : des jarres avec des résidus de vin.'],
  ['vers −600', 'Des Grecs de Phocée fondent Massalia… Marseille ! Ils apportent la vigne et le vin en Gaule.'],
  ['Antiquité', 'Les Romains étendent la vigne dans toute la Gaule : vallée du Rhône, Bordeaux, Bourgogne, Moselle.'],
  ['XIIe siècle', 'Les moines cisterciens créent le Clos de Vougeot et étudient les parcelles : la notion de terroir est née.'],
  ['1152', 'Aliénor d’Aquitaine épouse Henri Plantagenêt, futur roi d’Angleterre : le vin de Bordeaux (le « claret ») part pour des siècles vers l’Angleterre.'],
  ['XIVe siècle', 'Les papes s’installent à Avignon : leurs vignes donneront Châteauneuf-du-Pape.'],
  ['XVIIe siècle', 'Les bouteilles en verre épais et le bouchon de liège se répandent : on peut enfin faire vieillir le vin… et faire des bulles.'],
  ['1855', 'Classement des vins de Bordeaux pour l’Exposition universelle de Paris.'],
  ['1863-1900', 'Le phylloxéra, un puceron venu d’Amérique, détruit presque tout le vignoble européen. Il est sauvé en greffant les vignes sur des racines américaines résistantes.'],
  ['1907', 'Grande révolte des vignerons du Languedoc contre la fraude et la crise : des centaines de milliers de manifestants.'],
  ['1935', 'Création des appellations d’origine contrôlée (AOC) en France.'],
  ['1976', '« Jugement de Paris » : à l’aveugle, des vins californiens battent de grands bordeaux et bourgognes. Le Nouveau Monde entre dans la cour des grands.'],
  ['2015', 'Les climats de Bourgogne et les coteaux, maisons et caves de Champagne entrent au patrimoine mondial de l’UNESCO.'],
];

/* ---------- 🍽️ À table ---------- */
LHVC_SITE.ACCORDS_REGLES = [
  ['🤝 Ce qui pousse ensemble va ensemble', 'Un plat régional avec un vin de la même région : bouillabaisse et Cassis, choucroute et riesling, cassoulet et vin du Sud-Ouest.'],
  ['⚖️ Le poids', 'Un plat léger avec un vin léger, un plat riche avec un vin qui a du corps. Le vin ne doit pas écraser le plat, ni l’inverse.'],
  ['🍋 L’acidité', 'Un vin vif « coupe » le gras (fromage, friture, crème) et va bien avec les plats acides (tomate, vinaigrette légère, citron).'],
  ['🍰 Le sucre', 'Avec un dessert, le vin doit être au moins aussi sucré que le plat, sinon il paraît aigre.'],
  ['🌶️ Le piment et le sel', 'Le piment fait ressortir l’alcool et les tanins : préférer des blancs aromatiques un peu doux. Le salé (roquefort) aime le sucré (sauternes).'],
  ['🐟 Le mythe du poisson', 'Poisson et rouge, c’est possible : avec un rouge léger, peu tannique et servi frais (pinot noir, gamay). C’est surtout l’huile, la sauce et la cuisson qui comptent.'],
  ['🍳 Cuisiner au vin', 'Le vin de la sauce doit être bon à boire (pas forcément cher). On peut servir le même à table. L’alcool s’évapore en grande partie à la cuisson, pas entièrement.'],
];
LHVC_SITE.PLATS = [
  { plat: 'Bouillabaisse', em: '🐟', region: 'Provence', vin: 'Blanc de Cassis, rosé de Bandol', pourquoi: 'La soupe de poissons et le vin du même rivage : iode, safran et fraîcheur.' },
  { plat: 'Aïoli', em: '🧄', region: 'Provence', vin: 'Blanc ou rosé de Provence, Cassis', pourquoi: 'Un vin frais et franc pour tenir tête à l’ail.' },
  { plat: 'Daube provençale', em: '🍲', region: 'Provence', vin: 'Bandol rouge, Châteauneuf-du-Pape', pourquoi: 'Plat mijoté et épicé, vin solaire et charpenté.' },
  { plat: 'Pieds paquets', em: '🥘', region: 'Provence', vin: 'Rouge de Provence, Coteaux d’Aix', pourquoi: 'Un rouge du coin, ni trop léger ni trop boisé, pour la sauce tomate et vin blanc.' },
  { plat: 'Ratatouille, légumes grillés', em: '🍆', region: 'Provence', vin: 'Rosé de Provence, rouge léger du Luberon', pourquoi: 'Soleil et herbes de Provence.' },
  { plat: 'Pizza, pâtes à la tomate', em: '🍕', region: 'Italie', vin: 'Rouge italien (chianti, barbera), côtes-du-rhône', pourquoi: 'L’acidité de la tomate appelle des rouges vifs.' },
  { plat: 'Huîtres, fruits de mer', em: '🦪', region: 'Loire', vin: 'Muscadet, picpoul-de-pinet, chablis, entre-deux-mers', pourquoi: 'Des blancs secs, vifs et salins, comme l’eau de mer.' },
  { plat: 'Moules-frites', em: '🦐', region: 'Loire', vin: 'Muscadet, sauvignon de Loire', pourquoi: 'Un blanc vif pour la friture et les moules.' },
  { plat: 'Poisson grillé', em: '🎣', region: 'Provence', vin: 'Blanc de Provence, assyrtiko, albariño', pourquoi: 'Fraîcheur et notes salines.' },
  { plat: 'Saumon fumé, sushis', em: '🍣', region: 'Alsace', vin: 'Riesling sec, champagne, chablis', pourquoi: 'Acidité et bulles nettoient le gras du poisson.' },
  { plat: 'Foie gras', em: '🦆', region: 'Sud-Ouest', vin: 'Sauternes, jurançon moelleux, ou un champagne', pourquoi: 'Le grand classique du liquoreux ; les bulles, pour ceux qui le préfèrent plus léger.' },
  { plat: 'Magret, confit de canard', em: '🦆', region: 'Sud-Ouest', vin: 'Madiran, cahors, bergerac', pourquoi: 'Des rouges tanniques du même terroir, qui tiennent face au gras.' },
  { plat: 'Cassoulet', em: '🫘', region: 'Languedoc', vin: 'Minervois, corbières, cahors', pourquoi: 'Un rouge généreux pour un plat généreux.' },
  { plat: 'Choucroute', em: '🥬', region: 'Alsace', vin: 'Riesling, sylvaner', pourquoi: 'Un blanc sec et vif pour le chou et la charcuterie (ou une bière, chut).' },
  { plat: 'Bœuf bourguignon, coq au vin', em: '🐓', region: 'Bourgogne', vin: 'Bourgogne rouge (pinot noir)', pourquoi: 'Le même vin dans la cocotte et dans le verre.' },
  { plat: 'Poulet rôti', em: '🍗', region: 'Beaujolais', vin: 'Beaujolais (morgon, fleurie), bourgogne blanc', pourquoi: 'Le plat du dimanche, qui va avec presque tout.' },
  { plat: 'Gigot d’agneau', em: '🐑', region: 'Bordeaux', vin: 'Pauillac, saint-julien, ou un rouge du Rhône', pourquoi: 'Accord historique avec le cabernet.' },
  { plat: 'Côte de bœuf, barbecue', em: '🥩', region: 'Monde', vin: 'Syrah, malbec, cabernet', pourquoi: 'Tanins et fruit noir pour la viande grillée.' },
  { plat: 'Raclette, fondue, tartiflette', em: '🧀', region: 'Jura-Savoie', vin: 'Blanc de Savoie (apremont, chignin), chasselas', pourquoi: 'Un blanc léger et vif pour digérer le fromage fondu.' },
  { plat: 'Charcuterie', em: '🥓', region: 'Beaujolais', vin: 'Beaujolais, côtes-du-rhône, rosé', pourquoi: 'Le fruité et la légèreté du gamay.' },
  { plat: 'Curry, cuisine asiatique épicée', em: '🍛', region: 'Alsace', vin: 'Gewurztraminer, riesling demi-sec', pourquoi: 'Arômes exotiques et une pointe de sucre pour calmer le piment.' },
  { plat: 'Tajine, couscous', em: '🥙', region: 'Monde', vin: 'Rouge du Sud fruité, rosé, gris du Maroc', pourquoi: 'Des vins souples et épicés, sans trop de tanins.' },
  { plat: 'Burger', em: '🍔', region: 'Monde', vin: 'Rouge fruité : zinfandel, côtes-du-rhône, malbec', pourquoi: 'Simple et gourmand.' },
  { plat: 'Desserts au chocolat', em: '🍫', region: 'Languedoc', vin: 'Banyuls, maury, porto', pourquoi: 'Les vins doux naturels rouges, le seul vrai accord avec le chocolat.' },
  { plat: 'Tarte aux fruits, tarte Tatin', em: '🥧', region: 'Loire', vin: 'Coteaux-du-layon, vouvray moelleux', pourquoi: 'La douceur et l’acidité du chenin.' },
  { plat: 'Navettes, calissons, treize desserts', em: '🎄', region: 'Provence', vin: 'Muscat de Beaumes-de-Venise, vin cuit de Provence', pourquoi: 'La tradition provençale de Noël.' },
];
LHVC_SITE.FROMAGES = [
  { nom: 'Roquefort', vin: 'Sauternes, banyuls', pourquoi: 'Le sucré contre le salé : un accord célèbre.' },
  { nom: 'Comté', vin: 'Vin jaune, chardonnay ou savagnin du Jura', pourquoi: 'Même région, mêmes notes de noix.' },
  { nom: 'Chèvre (crottin de Chavignol)', vin: 'Sancerre, sauvignon de Loire', pourquoi: 'Ils viennent littéralement du même coteau.' },
  { nom: 'Munster', vin: 'Gewurztraminer', pourquoi: 'Un blanc aromatique pour un fromage qui a du caractère.' },
  { nom: 'Brie, camembert', vin: 'Champagne, cidre, ou un rouge léger', pourquoi: 'Les bulles et l’acidité nettoient la crème.' },
  { nom: 'Époisses', vin: 'Bourgogne blanc, marc de Bourgogne', pourquoi: 'Un fromage puissant de Bourgogne avec ses voisins.' },
  { nom: 'Reblochon, tomme de Savoie', vin: 'Blancs de Savoie, mondeuse', pourquoi: 'Le fromage et le vin de la montagne.' },
  { nom: 'Mont d’Or', vin: 'Blanc du Jura', pourquoi: 'Chaud au four, avec le blanc du même massif.' },
  { nom: 'Banon (chèvre en feuille de châtaignier)', vin: 'Blanc de Provence, rosé', pourquoi: 'Le fromage de chez nous, avec un vin de chez nous.' },
  { nom: 'Parmesan, vieille mimolette', vin: 'Rouge italien, porto tawny', pourquoi: 'Des fromages affinés, des vins aux notes évoluées.' },
  { nom: 'Bleu d’Auvergne, fourme d’Ambert', vin: 'Moelleux, rivesaltes', pourquoi: 'Comme le roquefort, en plus doux.' },
  { nom: 'Plateau de fromages varié', vin: 'Un blanc sec plutôt qu’un rouge', pourquoi: 'Le blanc va avec la plupart des fromages ; le rouge tannique se heurte souvent à eux.' },
];

/* =========================================================
 * v3.1 — 🫧 LES BULLES et 🌸 LE ROSÉ
 * ========================================================= */
LHVC_SITE.BULLES = {
  intro: 'Champagne, crémant, prosecco, cava, pétillant naturel… Toutes les bulles viennent du gaz carbonique produit par une fermentation (ou, pour les moins chères, ajouté). Ce qui les distingue : la façon de le garder dans la bouteille.',
  methodes: [
    { titre: '🍾 Méthode traditionnelle (ou champenoise)', txt: 'Un vin sec est mis en bouteille avec un peu de sucre et de levures (la liqueur de tirage) : une 2e fermentation se fait DANS la bouteille et crée les bulles. Le vin vieillit ensuite sur ses levures, puis on les fait glisser vers le goulot (remuage) et on les expulse (dégorgement). Bulles fines, arômes de brioche. Champagne, crémants, cava, franciacorta.', ex: 'Champagne, crémants, cava, franciacorta' },
    { titre: '🍐 Méthode ancestrale', txt: 'La plus ancienne : on met en bouteille un vin qui n’a pas fini sa première fermentation ; elle s’y termine et donne les bulles. Souvent un peu sucré, peu alcoolisé, parfois un léger dépôt. C’est le principe des pétillants naturels (« pét-nat »).', ex: 'Blanquette de Limoux méthode ancestrale, Gaillac, Bugey-Cerdon, pét-nat' },
    { titre: '🥂 Méthode dioise', txt: 'Une variante de l’ancestrale propre à la Drôme : la fermentation est arrêtée par le froid, puis le vin est filtré. Le muscat donne des bulles douces et parfumées.', ex: 'Clairette de Die' },
    { titre: '🏭 Cuve close (ou méthode Charmat)', txt: 'La 2e fermentation se fait dans une grande cuve fermée, puis le vin est mis en bouteille sous pression. Plus rapide et moins cher, il garde des arômes de fruit frais. Bulles plus grosses.', ex: 'Prosecco, asti, la plupart des lambruscos' },
    { titre: '💨 Gazéification', txt: 'On ajoute du gaz carbonique dans le vin, comme pour un soda. Bulles grosses qui disparaissent vite : réservé aux vins les plus simples.', ex: '« Vin mousseux gazéifié » sur l’étiquette' },
  ],
  dosages: [
    ['Brut nature (ou zéro dosage)', 'moins de 3 g/l'],
    ['Extra-brut', '0 à 6 g/l'],
    ['Brut', 'moins de 12 g/l : le plus courant'],
    ['Extra-dry', '12 à 17 g/l'],
    ['Sec', '17 à 32 g/l (déjà bien sucré, malgré son nom !)'],
    ['Demi-sec', '32 à 50 g/l : pour le dessert'],
    ['Doux', 'plus de 50 g/l'],
  ],
  dosageNote: 'Le dosage, c’est la « liqueur d’expédition » ajoutée après le dégorgement pour remplir la bouteille : un mélange de vin et de sucre. Plus il y en a, plus le vin est doux.',
  cremants: [
    ['Crémant d’Alsace', 'Le plus produit des crémants, souvent à base de pinot blanc.', 'Alsace'],
    ['Crémant de Bourgogne', 'Chardonnay et pinot noir, comme en Champagne voisine.', 'Bourgogne'],
    ['Crémant de Loire', 'Chenin, cabernet franc, chardonnay : vif et fruité.', 'Loire'],
    ['Crémant de Limoux', 'Dans l’Aude, à côté de la Blanquette, avec chardonnay et chenin.', 'Languedoc'],
    ['Crémant du Jura', 'Chardonnay surtout, parfois savagnin.', 'Jura-Savoie'],
    ['Crémant de Bordeaux', 'Sémillon, sauvignon, ou cépages rouges vinifiés en blanc et en rosé.', 'Bordeaux'],
    ['Crémant de Die', 'Clairette surtout : plus sec que la Clairette de Die.', 'Rhône'],
    ['Crémant de Savoie', 'Le dernier-né (2015), avec les cépages locaux jacquère et altesse.', 'Jura-Savoie'],
  ],
  cremantNote: 'Huit crémants français, tous faits comme le champagne (méthode traditionnelle, au moins 9 mois sur lattes). Souvent deux à trois fois moins chers : le meilleur rapport qualité-prix des bulles.',
  champagne: [
    ['Les cépages', 'Chardonnay (finesse), pinot noir (structure) et meunier (fruit), parfois en assemblage, parfois seuls.'],
    ['Blanc de blancs, blanc de noirs', 'Blanc de blancs : 100 % chardonnay. Blanc de noirs : raisins noirs (pinot noir, meunier) pressés doucement pour garder un jus blanc.'],
    ['Le rosé', 'Le seul vin d’Europe où l’on peut faire du rosé en mélangeant du vin blanc et un peu de vin rouge. On peut aussi le faire par saignée.'],
    ['Sans année ou millésimé', 'La plupart des champagnes assemblent plusieurs années (« brut sans année ») pour garder un style constant. Le millésimé ne vient que d’une année, jugée belle.'],
    ['La cuvée de prestige', 'Le meilleur vin d’une maison (Dom Pérignon chez Moët, Cristal chez Roederer…), souvent millésimé et vieilli longtemps.'],
    ['Le code sur l’étiquette', 'NM : négociant-manipulant, une maison qui achète des raisins. RM : récoltant-manipulant, un vigneron qui fait son champagne avec ses raisins. CM : coopérative. MA : marque d’acheteur (marque de distributeur, par exemple).'],
    ['La pression', 'Environ 6 bars dans une bouteille, trois fois la pression d’un pneu de voiture : d’où le muselet et la bouteille épaisse.'],
    ['Le temps sur lattes', 'Au moins 15 mois en cave pour un champagne sans année, 3 ans pour un millésimé. Les grandes maisons vont bien au-delà.'],
  ],
  ailleurs: [
    { nom: 'Prosecco', flag: '🇮🇹', txt: 'Vénétie et Frioul, cépage glera, en cuve close : léger, fruité (poire, pomme), à boire jeune. Il fait le spritz.' },
    { nom: 'Franciacorta', flag: '🇮🇹', txt: 'Lombardie, méthode traditionnelle, chardonnay et pinot : le « champagne italien ».' },
    { nom: 'Asti et moscato d’Asti', flag: '🇮🇹', txt: 'Piémont, muscat, doux et peu alcoolisé : le dessert en bulles.' },
    { nom: 'Lambrusco', flag: '🇮🇹', txt: 'Émilie-Romagne : un ROUGE pétillant, sec ou doux, qui va très bien avec la charcuterie.' },
    { nom: 'Cava', flag: '🇪🇸', txt: 'Surtout en Catalogne, méthode traditionnelle, avec macabeu, xarel·lo et parellada. Né à la fin du XIXe siècle.' },
    { nom: 'Sekt', flag: '🇩🇪', txt: 'Le mousseux allemand. Le « Winzersekt » est fait par un vigneron avec ses raisins, souvent du riesling.' },
    { nom: 'Bulles anglaises', flag: '🇬🇧', txt: 'Le sud de l’Angleterre a des sols de craie comme la Champagne : avec le réchauffement, ses mousseux sont devenus réputés.' },
    { nom: 'Cap Classique', flag: '🇿🇦', txt: 'Le nom des bulles sud-africaines en méthode traditionnelle.' },
  ],
  service: [
    ['🌡️ Température', '8 à 10 °C. Trop froid, on ne sent plus rien ; un grand champagne millésimé peut être servi vers 10-12 °C.'],
    ['🥂 Flûte ou verre à vin ?', 'La flûte garde les bulles, mais bride les arômes. De plus en plus de gens servent les beaux champagnes dans un verre à vin blanc.'],
    ['🍾 Ouvrir', 'Bouteille inclinée, pouce sur le bouchon, on tourne la BOUTEILLE. Un soupir, pas une détonation : le bruit gaspille les bulles (et les yeux des voisins).'],
    ['⚔️ Le sabrage', 'Ouvrir au sabre, en glissant la lame le long de la couture de la bouteille jusqu’au col. Tradition attribuée aux hussards de Napoléon. Spectaculaire… et dangereux.'],
    ['🥄 La petite cuillère', 'Une cuillère dans le goulot pour garder les bulles : c’est un mythe, des tests l’ont montré. Un bouchon hermétique et le froid, ça marche mieux.'],
  ],
};

LHVC_SITE.ROSE = {
  intro: 'Le rosé n’est pas un mélange de rouge et de blanc : c’est un vin fait avec des raisins noirs, dont on garde très peu de temps les peaux (c’est dans la peau qu’est la couleur). Longtemps regardé de haut, c’est aujourd’hui un vin à part entière, avec ses grands terroirs, ses crus classés et même des rosés de garde.',
  chiffres: [
    ['🇫🇷 La France, n°1 mondial', 'Premier producteur de rosé au monde (environ un tiers des volumes, devant l’Espagne et l’Italie) et premier consommateur (environ un tiers de la consommation mondiale).'],
    ['🍷 Près d’un quart du vin français', 'Le rosé pèse un peu moins d’un quart de la production de vin français.'],
    ['🌞 La Provence', 'Environ 90 % des Côtes de Provence sont du rosé : un cas presque unique au monde, où une région entière a choisi le rosé.'],
    ['🌍 En pleine croissance', 'Le rosé représente environ un vin tranquille sur dix bu dans le monde, une part qui a beaucoup progressé depuis le début des années 2000.'],
  ],
  faire: [
    ['🍇 Le pressurage direct', 'Les raisins noirs sont pressés tout de suite : le jus prend juste un peu de couleur au contact des peaux. Rosés très pâles, fins et frais, comme en Provence.'],
    ['⏳ La macération courte (ou saignée)', 'Les raisins macèrent quelques heures (parfois une nuit) avec leurs peaux, puis on « saigne » la cuve en tirant une partie du jus. Rosés plus colorés, plus fruités et plus vineux, comme le tavel. Le reste de la cuve donne un rouge plus concentré.'],
    ['🩶 Le vin gris', 'Un rosé encore plus pâle, presque blanc : des raisins noirs (ou gris) pressés très doucement. Gris de Toul en Lorraine, « gris de gris » des sables de Camargue, gris du Maroc.'],
    ['❄️ Le froid et la nuit', 'Beaucoup de rosés sont vendangés la nuit ou au petit matin, et vinifiés au frais, pour garder les arômes et éviter que la couleur ne fonce.'],
    ['🚫 Le mélange', 'Mélanger du vin rouge et du vin blanc pour faire un rosé tranquille est interdit en Europe. Seule exception : le champagne rosé.'],
  ],
  couleurs: [
    ['Gris, pelure d’oignon', 'Le plus pâle, presque blanc, avec un reflet rosé ou cuivré.'],
    ['Pétale de rose, litchi', 'Rose très clair : le style provençal.'],
    ['Pêche, abricot, saumon', 'Rose orangé : grenache et cinsault, ou un rosé qui a un peu vieilli.'],
    ['Corail, framboise', 'Rose franc, plus soutenu.'],
    ['Groseille, cerise, grenadine', 'Les plus foncés : rosés de saignée, tavel, syrah, cabernet.'],
    ['Œil-de-perdrix', 'Vieux nom d’un rosé pâle de pinot noir, encore utilisé en Suisse (Neuchâtel).'],
  ],
  couleurNote: 'La couleur vient du cépage et du temps de contact avec les peaux, pas de la qualité. En Provence, un Centre de recherche consacré au rosé a même établi un nuancier officiel.',
  cepages: ['grenache', 'cinsault', 'syrah', 'mourvedre', 'tibouren', 'carignan', 'cabernet-franc', 'pinot-noir', 'gamay', 'sciaccarellu', 'nielluccio', 'negrette'],
  styles: [
    // Provence
    { nom: 'Côtes de Provence', region: 'Provence', txt: 'Pâle, sec, frais, agrumes, pêche blanche et fruits rouges légers. Grenache, cinsault, syrah, parfois tibouren. Cinq terroirs peuvent ajouter leur nom : Sainte-Victoire, Fréjus, La Londe, Pierrefeu et Notre-Dame-des-Anges.' },
    { nom: 'Coteaux d’Aix-en-Provence', region: 'Provence', txt: 'Autour d’Aix, entre Durance et Sainte-Victoire : des rosés un peu plus amples, souvent avec de la syrah.' },
    { nom: 'Coteaux Varois en Provence', region: 'Provence', txt: 'Au cœur du Var, autour de Brignoles : plus en altitude, des rosés frais et fruités.' },
    { nom: 'Bandol rosé', region: 'Provence', txt: 'Avec le mourvèdre : plus de structure, il tient à table et peut vieillir quelques années.' },
    { nom: 'Cassis rosé', region: 'Provence', txt: 'À deux pas de Marseille, entre falaises et calanques. Cassis est surtout connu pour son blanc, mais son rosé mérite le détour.' },
    { nom: 'Bellet', region: 'Provence', txt: 'Sur les collines de Nice, minuscule appellation aux cépages rares (braquet, folle noire) : des rosés fins et rares.' },
    // Rhône, Languedoc
    { nom: 'Tavel', region: 'Rhône', txt: 'La seule appellation du Rhône qui ne fait QUE du rosé. Coloré, puissant, épicé, souvent issu de saignée : un « rosé de repas » surnommé « le roi des rosés ».' },
    { nom: 'Lirac et Côtes-du-Rhône', region: 'Rhône', txt: 'Le voisin de Tavel et la grande appellation rhodanienne : rosés généreux de grenache, cinsault et syrah.' },
    { nom: 'Languedoc et Pays d’Oc', region: 'Languedoc', txt: 'Un énorme réservoir de rosés fruités et souvent bon marché : parfaits pour le barème à 10 € du club !' },
    { nom: 'Sable de Camargue « gris de gris »', region: 'Languedoc', txt: 'Vignes plantées dans le sable, entre étangs et mer : des vins gris très pâles et iodés.' },
    // Sud-Ouest, Bordeaux
    { nom: 'Fronton', region: 'Sud-Ouest', txt: 'Près de Toulouse, avec la négrette : des rosés aux notes de violette et de réglisse.' },
    { nom: 'Irouléguy et Béarn', region: 'Sud-Ouest', txt: 'Au Pays basque et en Béarn : tannat et cabernets donnent des rosés plus charpentés.' },
    { nom: 'Bordeaux rosé et Clairet', region: 'Bordeaux', txt: 'Rosé de merlot et de cabernet ; le clairet, plus foncé, est entre rosé et rouge léger : l’héritier du « claret » des Anglais au Moyen Âge.' },
    // Loire
    { nom: 'Rosé d’Anjou, Cabernet d’Anjou', region: 'Loire', txt: 'Tendres, avec une pointe de sucre (surtout le cabernet d’Anjou). Le « Rosé de Loire », lui, est sec.' },
    { nom: 'Touraine, Chinon, Sancerre rosé', region: 'Loire', txt: 'Rosés secs et vifs : de cabernet franc en Touraine et à Chinon, de pinot noir à Sancerre.' },
    // Bourgogne, Champagne, Lorraine
    { nom: 'Marsannay rosé', region: 'Bourgogne', txt: 'Le seul village de la Côte d’Or à avoir une appellation pour son rosé, de pinot noir.' },
    { nom: 'Rosé des Riceys', region: null, txt: 'Un rosé tranquille et rare de Champagne, 100 % pinot noir, qui peut vieillir.' },
    { nom: 'Côtes de Toul (gris de Toul)', region: null, txt: 'En Lorraine : un vin gris très pâle, de gamay surtout.' },
    // Corse
    { nom: 'Corse (Ajaccio, Patrimonio, Porto-Vecchio…)', region: 'Corse', txt: 'Sciaccarellu et nielluccio donnent des rosés parfumés, souvent épicés, avec une belle fraîcheur.' },
  ],
  monde: [
    { nom: 'Rosado de Navarre', flag: '🇪🇸', txt: 'Grenache (garnacha) en saignée : rosés colorés et fruités. L’Espagne est le 2e producteur de rosé au monde.' },
    { nom: 'Chiaretto et cerasuolo', flag: '🇮🇹', txt: 'Le chiaretto, rosé pâle des bords du lac de Garde ; le cerasuolo d’Abruzzo, rosé foncé « couleur cerise » de montepulciano.' },
    { nom: 'Rosato des Pouilles', flag: '🇮🇹', txt: 'Au talon de la botte, le negroamaro donne des rosés généreux, une vieille tradition locale.' },
    { nom: 'Mateus', flag: '🇵🇹', txt: 'Le rosé portugais légèrement pétillant, dans sa bouteille ronde et plate : un best-seller mondial des années 1950 à 1970.' },
    { nom: 'White zinfandel', flag: '🇺🇸', txt: 'Rosé américain doux et très pâle (« blush »), né presque par accident dans les années 1970 d’une fermentation qui s’était arrêtée.' },
    { nom: 'Grèce, Liban', flag: '🇬🇷', txt: 'Rosés de soleil à découvrir : agiorgitiko ou xinomavro en Grèce, cinsault au Liban.' },
  ],
  idees: [
    ['🎨 Couleur ≠ qualité', 'Un rosé pâle n’est pas forcément meilleur ni plus léger qu’un rosé foncé : la couleur dépend de la méthode et du cépage.'],
    ['🍬 « Le rosé, c’est sucré »', 'Faux : la grande majorité des rosés de France sont secs. Seuls quelques styles (cabernet d’Anjou, white zinfandel) sont doux.'],
    ['📅 À boire jeune… le plus souvent', 'La plupart des rosés se boivent dans l’année ou la suivante, pour leur fraîcheur. Mais Bandol, Tavel, certains crus classés de Provence ou les rosés des Riceys savent vieillir.'],
    ['🧊 Le « rosé piscine »', 'Un rosé servi sur des glaçons, dans un grand verre : une mode née sur la Côte d’Azur. Pas un sacrilège pour un rosé simple et fruité ; à éviter pour un beau rosé, que l’eau dilue.'],
    ['🌡️ Bien frais, pas glacé', '8 à 10 °C. Trop froid, il perd ses arômes.'],
    ['🍽️ Pas que l’été', 'Le rosé va très bien avec la cuisine méditerranéenne, épicée ou asiatique, toute l’année.'],
  ],
};

/* Ajouts v3.1 au reste du site */
LHVC_SITE.DOMAINES.push(
  { id: 'minuty', nom: 'Château Minuty', region: 'Provence', lieu: 'Gassin, presqu’île de Saint-Tropez', style: 'rosé · cru classé de Provence',
    faits: ['L’un des crus classés de Provence de 1955.', 'Avec sa chapelle au milieu des vignes, il est devenu l’un des visages du rosé de Saint-Tropez dans le monde.'], cepages: ['grenache', 'cinsault'] },
  { id: 'cibonne', nom: 'Clos Cibonne', region: 'Provence', lieu: 'Le Pradet, près de Toulon', style: 'rosé et rouge · tibouren',
    faits: ['Cru classé de Provence en 1955.', 'Le domaine a sauvé le tibouren, vieux cépage provençal presque oublié : ses cuvées en contiennent environ 90 %.', 'Ses rosés vieillissent en vieux foudres, sous un léger voile de levures : un style à part, qui vieillit très bien.'], cepages: ['tibouren', 'grenache'] },
  { id: 'ott', nom: 'Domaines Ott', region: 'Provence', lieu: 'Côtes de Provence et Bandol', style: 'rosé, rouge, blanc',
    faits: ['Famille venue d’Alsace et installée en Provence au début du XXe siècle, pionnière du rosé de qualité.', 'Sa bouteille en forme d’amphore, créée dans les années 1930, est devenue un emblème du rosé provençal.'] },
  { id: 'esclans', nom: 'Château d’Esclans', region: 'Provence', lieu: 'La Motte (Var)', style: 'rosé',
    faits: ['Racheté en 2006 par Sacha Lichine, fils d’une famille bordelaise célèbre.', 'Son rosé « Whispering Angel » a lancé la mode des rosés de Provence haut de gamme dans le monde entier.'], cepages: ['grenache'] },
  { id: 'codorniu', nom: 'Codorníu', pays: 'espagne', lieu: 'Sant Sadurní d’Anoia (Catalogne)', style: 'cava',
    faits: ['L’une des plus anciennes maisons d’Espagne : c’est elle qui a fait l’un des premiers cavas en méthode traditionnelle, en 1872.', 'Ses caves modernistes, du début du XXe siècle, sont classées monument historique.'], cepages: ['macabeu', 'xarello'] },
  { id: 'bollinger', nom: 'Bollinger', region: null, pays: 'champagne', lieu: 'Aÿ (Champagne)', style: 'champagne, réputé pour le pinot noir',
    faits: ['Maison familiale fondée en 1829, connue pour ses vins vinifiés en partie en fûts de chêne.', 'Le champagne fétiche de James Bond depuis les années 1970.'], cepages: ['pinot-noir'] },
);
LHVC_SITE.CLASSEMENTS.push(
  { titre: '🌸 Les crus classés de Provence', txt: 'Un classement de 1955, avant même la création de l’appellation Côtes de Provence (1977) : 23 domaines distingués à l’époque, 18 aujourd’hui (Minuty, Sainte-Roseline, Clos Cibonne, Château de Selle et Clos Mireille des Domaines Ott, Galoupet, Rimauresq…). Le seul classement de France où le rosé est roi.' },
);
LHVC_SITE.GLOSSAIRE.push(
  ['Vin gris', 'Rosé très pâle, presque blanc, de raisins noirs ou gris pressés très doucement (gris de Toul, gris de gris de Camargue).'],
  ['Rosé de saignée', 'Rosé tiré d’une cuve de raisins noirs après quelques heures de macération : coloré et fruité.'],
  ['Œil-de-perdrix', 'Vieux nom d’un rosé pâle de pinot noir, encore utilisé en Suisse.'],
  ['Rosé piscine', 'Rosé servi avec des glaçons dans un grand verre ; certains producteurs en font exprès, plus concentrés.'],
  ['Clairet', 'Vin de Bordeaux entre le rosé et le rouge léger, l’ancêtre du « claret ».'],
  ['Prise de mousse', 'La 2e fermentation qui crée les bulles, en bouteille ou en cuve.'],
  ['Remuage', 'Faire tourner et incliner peu à peu les bouteilles pour amener le dépôt de levures dans le goulot. Autrefois à la main, sur des pupitres.'],
  ['Dégorgement', 'Retirer le dépôt de levures en ouvrant la bouteille (le goulot est souvent gelé pour faire un petit glaçon).'],
  ['Dosage', 'Le sucre ajouté juste après le dégorgement. Il décide si les bulles sont brut, extra-brut, demi-sec…'],
  ['Sur lattes', 'Les bouteilles qui vieillissent couchées en cave, sur leurs levures, avant le dégorgement.'],
  ['Muselet', 'Le petit grillage métallique qui tient le bouchon d’un mousseux. Sa capsule fait le bonheur des collectionneurs (les placomusophiles).'],
  ['Pétillant naturel (pét-nat)', 'Bulles en méthode ancestrale, souvent nature, parfois troubles.'],
  ['Saignée', 'Méthode de rosé : on tire du jus d’une cuve de raisins noirs après quelques heures de macération.'],
  ['Pressurage direct', 'Méthode de rosé : les raisins noirs sont pressés sans attendre, pour un jus à peine coloré.'],
  ['Blanc de blancs', 'Vin blanc fait de raisins blancs. En Champagne : 100 % chardonnay.'],
  ['Blanc de noirs', 'Vin blanc fait de raisins noirs, pressés doucement.'],
);
LHVC_SITE.PLATS.push(
  { plat: 'Apéritif, gougères', em: '🥂', region: 'Bourgogne', vin: 'Crémant, champagne brut', pourquoi: 'Des bulles vives pour ouvrir l’appétit ; gougères et crémant de Bourgogne, c’est le classique.' },
  { plat: 'Salade niçoise, tapenade', em: '🥗', region: 'Provence', vin: 'Rosé de Provence', pourquoi: 'Olives, anchois, légumes crus : un rosé sec et frais.' },
  { plat: 'Grillades d’été, merguez', em: '🔥', region: 'Rhône', vin: 'Tavel, Bandol rosé', pourquoi: 'Des rosés qui ont du corps pour tenir face au grill.' },
  { plat: 'Fraises, desserts aux fruits rouges', em: '🍓', region: 'Loire', vin: 'Crémant rosé, demi-sec rosé', pourquoi: 'Des bulles rosées un peu douces, comme le dessert.' },
  { plat: 'Cuisine thaïe, vietnamienne', em: '🥢', region: 'Provence', vin: 'Rosé sec, riesling', pourquoi: 'Fraîcheur et fruit pour les herbes et le piment doux.' },
  { plat: 'Brunch, œufs brouillés', em: '🍳', region: 'Bourgogne', vin: 'Crémant, prosecco', pourquoi: 'Les bulles légères vont avec les œufs, et le brunch, c’est la fête.' },
  { plat: 'Spritz et antipasti', em: '🫒', region: 'Italie', vin: 'Prosecco, lambrusco', pourquoi: 'L’apéritif à l’italienne : légèreté et charcuterie.' },
);
LHVC_SITE.HISTOIRE.splice(LHVC_SITE.HISTOIRE.findIndex(h => h[0] === 'XVIIe siècle'), 0,
  ['1531', 'Première trace écrite d’un vin à bulles : la Blanquette de Limoux, chez les moines de l’abbaye de Saint-Hilaire.'],
);
LHVC_SITE.HISTOIRE.splice(LHVC_SITE.HISTOIRE.findIndex(h => h[0] === 'XVIIe siècle') + 1, 0,
  ['1662', 'L’Anglais Christopher Merret décrit comment ajouter du sucre au vin pour le faire mousser, avant que la Champagne ne maîtrise ses bulles.'],
);

/* =========================================================
 * v3.4 — 🧃 SANS ALCOOL (et petits degrés)
 * ========================================================= */
LHVC_SITE.SANS_ALCOOL = {
  intro: 'Pour Sam qui conduit, pour une future maman, pour un mois sans alcool ou simplement pour lever le pied : les vins sans alcool ont fait d’énormes progrès. Ce sont de vrais vins, faits avec des raisins et fermentés, dont on retire l’alcool à la fin.',
  regles: [
    ['🏷️ « Vin désalcoolisé »', 'Depuis un règlement européen de décembre 2021, c’est un vin qui ne contient pas plus de 0,5 % d’alcool.'],
    ['🏷️ « Vin partiellement désalcoolisé »', 'Plus de 0,5 % d’alcool, mais moins que le minimum normal de sa catégorie (environ 8,5 à 9 % pour un vin tranquille).'],
    ['📍 Et les appellations ?', 'Un vin AOP ou IGP ne peut être que « partiellement » désalcoolisé, et seulement si les règles de l’appellation le prévoient. Un vin totalement désalcoolisé est donc un vin sans indication géographique : il ne peut pas s’appeler champagne, bordeaux ou côtes-de-provence.'],
    ['🌿 Et le bio ?', 'Les procédés de désalcoolisation n’étaient pas autorisés en bio dans les règles européennes de 2024 : un vin désalcoolisé ne pouvait pas porter le logo bio. Les règles évoluent, à vérifier sur l’étiquette.'],
    ['🧪 « Boisson à base de vin désalcoolisé »', 'Quand on ajoute des arômes ou d’autres ingrédients non prévus pour le vin, le produit n’a plus le droit au mot « vin » : c’est une boisson. À lire attentivement sur l’étiquette.'],
  ],
  methodes: [
    ['🌡️ La distillation sous vide', 'Sous vide, l’alcool s’évapore vers 30 °C au lieu de 78 °C : on l’enlève sans « cuire » le vin.'],
    ['🌀 La colonne à cônes rotatifs', 'Le vin coule en couche très fine sur des cônes qui tournent, sous vide : on capte d’abord les arômes, puis on retire l’alcool, et on remet les arômes dans le vin.'],
    ['🧫 L’osmose inverse (membranes)', 'Le vin passe à travers des membranes très fines qui séparent l’eau et l’alcool du reste ; on retire l’alcool, puis on remet l’eau.'],
  ],
  gout: [
    ['💧 L’alcool porte le goût', 'Il donne du corps, de la chaleur et transporte les arômes. Sans lui, un vin peut sembler plus fin, plus acide ou plus « creux ».'],
    ['🍬 Un peu de sucre', 'Pour retrouver de la rondeur, beaucoup de producteurs ajoutent un peu de moût de raisin. Regardez les sucres sur l’étiquette.'],
    ['🫧 Les bulles, ça marche mieux', 'La fraîcheur et les bulles compensent bien l’absence d’alcool : les pétillants sans alcool sont souvent les plus réussis.'],
    ['🥂 Blancs et rosés avant les rouges', 'Les blancs et rosés aromatiques s’en sortent mieux ; les rouges, qui comptent sur la structure et la chaleur, sont les plus difficiles.'],
    ['⏳ Fragile', 'Sans alcool, le vin se protège moins bien : une fois ouvert, au frais et à boire en deux ou trois jours. Pas de garde en cave.'],
    ['🪶 Plus léger', 'L’alcool apporte 7 calories par gramme : un vin sans alcool en contient beaucoup moins, surtout s’il est peu sucré.'],
  ],
  ailleurs: [
    ['🍇 Jus de raisin de vigneron', 'Pur jus, non fermenté, souvent d’un cépage précis : un vrai produit de dégustation, surtout en blanc ou rosé.'],
    ['🫧 Pétillant de raisin', 'Jus de raisin gazéifié : l’ambiance des bulles, sans fermentation.'],
    ['🍋 Le verjus', 'Jus acide de raisins encore verts, utilisé en cuisine depuis le Moyen Âge, et aujourd’hui dans les cocktails sans alcool.'],
    ['🍵 Kombucha et infusions', 'Les restaurants proposent de plus en plus des « accords sans alcool » : thés fermentés, infusions, jus travaillés.'],
  ],
  petitsDegres: [
    ['Moscato d’Asti', 'environ 5 % : doux, pétillant, au muscat'],
    ['Riesling Kabinett', 'souvent 7 à 9 % : un peu de sucre, beaucoup de fraîcheur'],
    ['Vinho verde', 'souvent autour de 9 à 11 % : léger et vif'],
    ['Piquette', 'autrefois la boisson des vendangeurs : de l’eau passée sur le marc de raisin, puis fermentée. Elle revient à la mode, légère et pétillante.'],
  ],
  conseils: [
    ['🌡️ Bien frais', '6 à 8 °C : le froid et les bulles aident.'],
    ['🍽️ À table', 'Comme un vin léger : apéritif, salades, poisson, cuisine asiatique. Un pétillant sans alcool avec un dessert aux fruits.'],
    ['🤰 Grossesse', 'Choisir un « 0,0 % » plutôt qu’un « moins de 0,5 % », et demander conseil à son médecin ou sa sage-femme.'],
    ['🚗 Sam', 'Le conducteur peut goûter avec tout le monde… et le club a même prévu sa bouteille dans le jeu (ci-dessous).'],
  ],
};
LHVC_SITE.DOMAINES.push(
  { id: 'frenchbloom', nom: 'French Bloom', region: 'Languedoc', lieu: 'Vins de base du côté de Limoux', style: 'pétillant sans alcool',
    faits: ['Cofondée par Maggie Frerejean-Taittinger, d’une famille du champagne, et lancée en 2021 : une des premières marques de pétillant sans alcool haut de gamme.',
      'Ses vins de base viennent du Languedoc (Limoux) plutôt que de Champagne : il faut des vins plus mûrs, qui gardent du goût une fois l’alcool retiré.'] },
);
LHVC_SITE.GLOSSAIRE.push(
  ['Vin désalcoolisé', 'Vin dont on a retiré l’alcool : 0,5 % au maximum (règle européenne de 2021).'],
  ['Vin partiellement désalcoolisé', 'Plus de 0,5 % d’alcool, mais moins que le minimum normal de sa catégorie.'],
  ['Colonne à cônes rotatifs', 'Machine qui retire l’alcool d’un vin sous vide, en captant d’abord ses arômes pour les lui rendre.'],
  ['Verjus', 'Jus acide de raisins verts, utilisé en cuisine et dans les cocktails sans alcool.'],
  ['Piquette', 'Boisson légère faite en passant de l’eau sur le marc de raisin, puis en la faisant fermenter.'],
);
