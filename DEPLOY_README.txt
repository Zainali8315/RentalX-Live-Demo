RentalX Live Demo Deployment Package

This folder contains only the static frontend files required for GitHub Pages, Netlify, or Vercel.
No Node.js server, Python server, PHP runtime, database, or build command is required.

GitHub Pages:
1. Create a new public GitHub repository, for example: rentalx-car-rental.
2. Upload every file and folder from this directory to the repository root.
3. Open repository Settings > Pages.
4. Under Build and deployment, select Deploy from a branch.
5. Select branch main and folder /(root), then Save.
6. Wait for the Pages deployment to complete.

Netlify:
1. Sign in to Netlify.
2. Open the manual deploy / drag-and-drop publisher.
3. Drag this entire folder into the deployment area.

Important:
- The demo uses browser localStorage, so each visitor has separate demo data.
- Payment and SMS operations are simulations/mock implementations.
- Do not add real API keys, bank credentials, or secrets to this public folder.
