# review-table

## Setup

### Prerequisites

- Node.js (20+)
- npm

### Install

```bash
git clone https://github.com/aniTech-addict/review-table.git
cd review-table
npm install
```

`npm install` also sets up the Husky pre-commit hook (runs Prettier on staged files via `lint-staged`).

### Environment

Create a `.env` file in the project root:

```env
DATABASE_URL=your_postgresql_connection_string
```

### Run

```bash
npm run dev
```

Open `http://localhost:3000`.

### Scripts

| Command         | Description                  |
| --------------- | ---------------------------- |
| `npm run dev`   | Start the development server |
| `npm run build` | Build for production         |
| `npm start`     | Start the production server  |
| `npm run lint`  | Run ESLint                   |
| `npm test`      | Run unit tests               |
