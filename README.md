# review-table

## Setup

### Prerequisites

- Node.js 22.18+ (or 24 LTS)
- npm

### Install

```bash
git clone https://github.com/ContribOS/ReviewCode.git
cd ReviewCode
npm install
```

Running `npm install` also sets up the Husky pre-commit hook, which formats staged files with Prettier through `lint-staged`.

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
