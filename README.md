# Prototype de vœux interactifs — 2027

## Tester
1. Décompresser le ZIP.
2. Ouvrir le dossier dans VS Code.
3. Ouvrir `index.html` dans un navigateur.
4. Saisir un prénom, cocher la case d'information, puis tester le message, la réponse et les feux d'artifice.

Dès que le visiteur commence à saisir son prénom, la musique tente automatiquement
de démarrer. Si le navigateur bloque la lecture automatique, le bouton « Activer la
musique » en bas à droite permet de la lancer. Ce bouton permet aussi de couper ou
de reprendre le son.
La piste utilisée est `assets/audio/3XDAVSRECONNAISSANCE ( CLIP OFFICIEL).mp3`.

Le site fonctionne sans installation côté visiteur. Les polices distantes nécessitent Internet ; une police de remplacement sera utilisée hors ligne.

## Brancher Formspree
1. Créer un formulaire sur https://formspree.io/.
2. Copier l'URL de réception exacte.
3. Remplacer la valeur `formspreeEndpoint` dans `config.js`.
4. Enregistrer et refaire un test connecté à Internet.

Le prototype envoie deux types d'événements au même formulaire, avec un objet
d'email distinctif pour chaque type :
- `VISITE` : prénom, date/heure ISO de visite et origine de page ;
- `MESSAGE_EN_RETOUR` : prénom, date/heure de visite, origine, réponse facultative et date/heure ISO d'envoi.

Tant que l'URL contient `REMPLACER_PAR_ID`, rien n'est transmis : le site fonctionne en mode aperçu. Vérifier les soumissions dans le tableau de bord Formspree après configuration. Pour recevoir aussi les réponses par courriel, activer les notifications email du formulaire dans les réglages Formspree ; l'objet de la notification identifie le prénom et le type d'événement.

## Fichiers
- `index.html` : contenu et étapes.
- `styles.css` : design responsive.
- `app.js` : navigation, Formspree et feux d'artifice Canvas 2D.
- `config.js` : URL Formspree.

## Confidentialité
La case visible informe le visiteur que son prénom et l'heure de sa visite seront enregistrés. Avant diffusion, préciser clairement qui reçoit les données, dans quel but et pendant combien de temps elles sont conservées. Le message en retour est facultatif. Consulter les conditions et la politique de confidentialité de Formspree ; ne pas promettre une suppression ou un anonymat non vérifiés.

## À confirmer avant la version finale
1. Style : cinématique (ciel nocturne et explosions), élégant (bleu nuit et or) ou festif (couleurs et musique activée volontairement).
2. Message : entièrement personnalisé, commun, ou commun avec prénom et passages personnalisés.
3. Partage : lien unique pour tous ou lien individuel par personne.
4. Musique : aucune, ou bouton d'activation volontaire.

Aucun site n'est publié et aucun message n'est envoyé à des contacts par ce prototype.
