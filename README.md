# SMS Monitor

A real-time SMS campaign monitoring dashboard built with React, TypeScript, and Vite.

The application integrates with Grafana to collect and analyze SMS campaign data, providing operators with an overview of message activity, delivery failures, error codes, and gateway performance.

The frontend and backend are developed entirely in TypeScript, with Vercel Serverless Functions handling backend requests and Upstash Redis providing persistent caching.

**[Live Demo](https://vite-api-control-kappa.vercel.app/)** · **[GitHub Repository](https://github.com/LucasViniciusBermudes/Vite-API-Control)**

## Features

- **Real-Time Monitoring:** Monitor SMS campaigns and message activity through a centralized dashboard.
- **Campaign Analytics:** Track message copies, failed numbers, and campaign performance.
- **Error Analysis:** Visualize failures by error code and SMS gateway.
- **Gateway Identification:** Automatically identify Sinch and Pontaltech error codes, including overlapping codes.
- **Detailed Message Inspection:** Open individual campaigns to inspect associated failed numbers and error information.
- **Live Client Overview:** Display aggregated campaign information for the current day.
- **Advanced Filtering:** Filter data by date, client ID, and message content.
- **Excel Export:** Export monitoring data to XLSX spreadsheets.
- **Persistent Cache:** Use Upstash Redis to preserve the first-seen timestamp of messages.
- **Demo Mode:** Explore the complete dashboard using realistic simulated data, without requiring Grafana credentials or external services.

## Demo Mode

The project includes a dedicated demo environment designed to make the application accessible as a portfolio project without exposing real customer information or credentials.

To activate it, simply enter `DEMO` in the API Key field on the initial screen.

Alternatively, click the example key displayed below the input to automatically activate demo mode.

For a public portfolio deployment, set the following environment variable in Vercel:

```env
DEMO_MODE=1
```

With this configuration, the application automatically uses simulated data regardless of the key entered.

### Simulated Data

The demo environment generates deterministic sample data based on the selected date, making the dashboard consistent across visits and suitable for screenshots.

It includes:

- 8 fictional message copies distributed across Sinch and Pontaltech gateways.
- Approximately 40 simulated failure records per execution.
- Live client overview data for the current date.
- Real error codes from the application's Sinch and Pontaltech reference tables.
- Sample data that preserves the relationships between message copies and their associated failures.

All dashboard features, including KPIs, tables, charts, filters, modals, and XLSX exports, work in demo mode.

## Tech Stack

| Technology | Purpose |
|---|---|
| React 18 | User interface |
| TypeScript | Frontend and backend development |
| Vite 5 | Development server and build tool |
| Tailwind CSS 3 | Styling and responsive layouts |
| Vercel Serverless Functions | Backend API endpoints |
| Grafana | Campaign data sources and monitoring |
| Upstash Redis | Persistent caching |
| SheetJS (xlsx) | Excel spreadsheet generation |
| Vercel | Deployment and hosting |

## Architecture

The application uses a lightweight architecture where the React frontend communicates with a TypeScript serverless function, which retrieves and combines data from two Grafana data sources.

### Data Flow

```text
                    Operators
                        |
                        v
                 React + Vite UI
                        |
                        v
                  /api/report
                Vercel Function
                        |
              +---------+---------+
              |                   |
              v                   v
        Grafana Redis       Grafana Infinity
        Data Source         Data Source
              |                   |
              v                   v
        Campaign Copies      Live Client Data
        Failure Samples      (Current Day)
              |                   |
              +---------+---------+
                        |
                        v
                Aggregated Response
                        |
                        v
                 Monitoring Dashboard
```

### Data Sources

The backend retrieves information from two Grafana data sources:

**1. Redis Data Source**

Provides two main datasets:

- **Campaign Copies:** Message copies sent by each client, displayed in the messages table and campaign ordering panel.
- **Failure Samples:** Records of failed phone numbers, used to generate error analytics and gateway breakdowns.

**2. Infinity Data Source**

Provides an aggregated live overview of SMS activity by client.

This data is primarily used for the current day and serves as a fallback for campaign totals when Redis data is unavailable.

### Linking Failures to Campaign Copies

One important aspect of the application is how individual failure records are associated with their original message copies.

Failure records do not contain a direct `copy_id` reference. Instead, the application matches them using the message text.

The frontend extracts the first 40 characters of the selected message copy and searches for matching text in the failure records.

This allows operators to select a campaign copy and inspect only the failed phone numbers associated with that message.

The detailed view includes:

- Translated error descriptions.
- SMS gateway identification.
- Formatted phone numbers.
- Failure timestamps.

## Backend API

The application includes a serverless endpoint responsible for retrieving and processing monitoring data.

### `GET /api/report`

Accepts the Grafana API key and filtering parameters, then retrieves and combines information from both Grafana data sources.

The endpoint returns aggregated data consumed by the React dashboard.

Requests to the Grafana data sources are executed in parallel to reduce response time.

### Upstash Cache

Upstash Redis stores message identifiers and their first-seen timestamps.

This information powers the campaign ordering panel, allowing operators to identify when a message was first observed.

The cache stores only the message UUID and timestamp, without storing phone numbers, message content, or operator information.

Without Upstash credentials, the dashboard remains functional, but the first-seen information is not persisted between development sessions or serverless executions.

## Getting Started

### Prerequisites

- Node.js 18 or later.
- npm.
- A Grafana instance with the required Redis and Infinity data sources (not required for demo mode).
- An Upstash Redis database (optional for local development).

### 1. Clone the repository

```bash
git clone https://github.com/LucasViniciusBermudes/Vite-API-Control.git

cd Vite-API-Control

npm install
```

### 2. Start the development server

```bash
npm run dev
```

Open the application at:

```text
http://localhost:5173
```

To explore the dashboard without external credentials, enter `DEMO` in the API Key field.

### 3. Configure Upstash Redis (Optional)

To enable persistent caching during local development, create a `.env` file in the project root:

```env
UPSTASH_REDIS_REST_URL=https://your-database.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-upstash-token
```

Create a free database through [Upstash Console](https://console.upstash.com/).

### 4. Configure Grafana

For real data integration, configure the following environment variables:

```env
GRAFANA_URL=https://your-grafana-instance.com
REDIS_DS_UID=your-redis-datasource-uid
INFTY_DS_UID=your-infinity-datasource-uid
```

The Grafana instance must have the required Redis and Infinity data sources configured.

The Grafana API key is entered by each operator through the application's initial screen.

## Build and Deployment

### Production Build

Generate the optimized production build:

```bash
npm run build
```

Run the production build locally:

```bash
npm run preview
```

### Deploying to Vercel

1. Import the GitHub repository into Vercel.
2. Configure the required environment variables.
3. Connect an Upstash Redis database through the Vercel Marketplace.
4. Deploy the application.

Vercel automatically detects the Vite configuration and deploys the frontend and serverless API functions.

### Environment Variables

| Variable | Required | Description |
|---|---|---|
| `GRAFANA_URL` | Real data | Grafana instance URL |
| `REDIS_DS_UID` | Real data | Grafana Redis data source UID |
| `INFTY_DS_UID` | Real data | Grafana Infinity data source UID |
| `UPSTASH_REDIS_REST_URL` | Optional | Upstash Redis REST URL |
| `UPSTASH_REDIS_REST_TOKEN` | Optional | Upstash Redis authentication token |
| `DEMO_MODE` | Optional | Forces simulated data when set to `1` |

## Deployment Workflow

The project uses Vercel's automatic deployments to support branch-based development.

| Git Action | Deployment |
|---|---|
| Push to `main` | Production deployment |
| Push to another branch | Isolated preview deployment |
| Open a Pull Request | Preview deployment associated with the PR |
| Merge into `main` | Updated production deployment |

This workflow allows changes to be tested in isolated environments before reaching production.

Previous deployments can also be promoted back to production through the Vercel dashboard if a rollback is needed.

## Project Structure

```text
Vite-API-Control/
├── api/
│   ├── _grafana.ts
│   ├── _seen_cache.ts
│   ├── _demo_data.ts
│   └── report.ts
├── src/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   │   ├── api.ts
│   │   ├── sinch-codes.ts
│   │   ├── pontal-codes.ts
│   │   ├── error-info.ts
│   │   ├── formatters.ts
│   │   ├── xlsx-export.ts
│   │   └── types.ts
│   ├── styles/
│   │   └── index.css
│   ├── App.tsx
│   └── main.tsx
├── public/
├── .env.example
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
├── vercel.json
└── vite.config.ts
```

## Security Considerations

- Grafana API keys are kept in browser memory and are not stored by the application on the server.
- Requests to the backend use HTTPS in production.
- Upstash stores only message identifiers and first-seen timestamps.
- Demo mode uses fictional data and does not require access to production services.
- The backend rejects requests without the required Grafana credentials when running in real-data mode.

## Troubleshooting

**Grafana returns 401 Unauthorized**

- Check whether the API key is valid and has not expired.
- Generate a new key through your Grafana account.

**API requests return 500 or time out**

- Check the Grafana instance availability.
- Review the Vercel Function Logs.
- Consider the execution time limits of your Vercel plan.

**First-seen cache is not persistent**

- Verify that `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are configured correctly.
- Without Upstash, the application does not persist this information.

**An error code has no description**

- Check the reference tables in `src/lib/sinch-codes.ts` and `src/lib/pontal-codes.ts`.
- Add the missing code and its description if necessary.

## About

SMS Monitor was developed as a full-stack project focused on API integration, data processing, real-time monitoring, and dashboard development.

The project explores the integration of React and TypeScript with external monitoring services, serverless architecture, and persistent caching to deliver a practical operational tool.
