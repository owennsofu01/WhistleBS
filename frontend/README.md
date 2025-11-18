# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is currently not compatible with SWC. See [this issue](https://github.com/vitejs/vite-plugin-react/issues/428) for tracking the progress.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

# Whistleblowing System Frontend

This is the **frontend implementation** of a whistleblowing system built using **React**, **TypeScript**, and **Tailwind CSS**. The system allows users to submit reports anonymously or with their identity, and provides an admin interface for managing reports and officers.

## Features Implemented So Far

### 1. **Complainant Report Form**
- Users can submit reports without logging in.
- Options to submit **anonymously** or provide a name.
- Supports **text input** for title, description, and category.
- Supports **evidence upload** (image, audio, video).
- Professionally styled using **Tailwind CSS**.
- Responsive layout for desktop and mobile.

### 2. **Admin Dashboard**
- Sidebar navigation: Dashboard, Reports, Officers, Settings.
- Dashboard overview with **Total Reports**, **Pending Review**, and **Reviewed** statistics.
- Reports table with:
  - ID, Title, Category, Status, Date, Anonymous, and Action columns.
  - **View** button to see individual report details.
  - Status badges with color coding.
- Search functionality to filter reports by title.

### 3. **Report Details Page**
- Displays full details of a selected report:
  - ID, Title, Category, Status, Description.
- Back link to the reports list.

### 4. **Report List Page**
- Table of all reports with **View** links.
- Clicking **View** navigates to report details page.
- Clean and professional table layout.

### 5. **Officer Management**
- Officer Page lists all officers with:
  - ID, Name, Department, Role, Status, and Action columns.
  - Status badges (Active / On Leave).
  - **View** link (placeholder for officer details page).
- **Add Officer Button** opens a **modal form**:
  - Input for Name, Department, Role, Status.
  - Dynamically updates officer list upon submission.
  - Cancel button closes modal.
- Fully responsive and professionally styled with Tailwind CSS.

### 6. **State Management**
- Used **React useState** for managing form data and modal visibility.
- Dynamic filtering and updates without backend integration.

### 7. **Routing**
- Using **React Router v6** for page navigation:
  - `/admin` → Admin Dashboard
  - `/reports` → Report List
  - `/reports/:id` → Report Details
  - `/officers` → Officer Management

## Technologies Used
- **React** + **TypeScript**
- **Tailwind CSS**
- **React Router v6**
- **React Icons**

## Next Steps
- Implement **officer details modal** when clicking "View".
- Integrate **backend APIs** for storing and retrieving reports and officers.
- Add **authentication and authorization** for admin and officer roles.
- Implement **file upload handling** for evidence.
- Add **real-time updates** and notifications for new reports.

## How to Run
1. Clone the repository:

```bash
git clone <repository-url>
