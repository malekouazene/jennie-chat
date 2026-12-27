# Jennie Birthday Chat
1. Créez un projet sur supabase.com.
2. Authentication > Sign In / Providers : activez "Anonymous sign-ins".
3. SQL Editor : exécutez supabase/schema.sql (une seule fois).
4. Copiez .env.local.example en .env.local, puis ajoutez l'URL du projet et la clé publique (anon ou publishable). Jamais la clé secrète.
5. `npm install` puis `npm run dev`, et ouvrez http://localhost:3000.
6. Test : un onglet normal et une fenêtre privée, même porte.
7. Vercel : importez le dépôt GitHub et ajoutez les deux variables.

Les signalements sont dans la table `reports`.
