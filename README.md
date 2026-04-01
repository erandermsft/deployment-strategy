# 🚀 Gradual Rollout Deployment Strategy – Demo

A complete demo showing **progressive traffic shifting** on Azure App Service with **Playwright E2E testing** and **automated health gates** to increase deployment confidence.

## The Problem

Deploying nightly and discovering failures the next morning. The team wants to deploy during office hours with confidence, catching issues before they affect all users.

## The Solution

```
┌─────────┐    ┌──────────────┐    ┌──────────────┐    ┌──────────────────────┐    ┌────────────┐
│  Build   │───▶│ Deploy to    │───▶│  Playwright   │───▶│  Progressive Rollout │───▶│ Slot Swap  │
│  & Test  │    │ Staging Slot │    │  E2E Tests    │    │  1% → 5% → 20% → 50%│    │ → Production│
└─────────┘    └──────────────┘    └──────────────┘    └──────────────────────┘    └────────────┘
                                                              │ Health Gate Fail
                                                              ▼
                                                        ┌────────────┐
                                                        │  Rollback  │
                                                        │  to 0%     │
                                                        └────────────┘
```

### How It Works

1. **Build** – Compile .NET app + React frontend, package as zip
2. **Deploy to Staging Slot** – Deploy to an isolated slot (zero downtime to production)
3. **Playwright E2E Tests** – Run full browser + API tests against the staging slot
4. **Progressive Rollout** – Gradually shift traffic from production to staging:
   - **1%** → wait 2 min → check health ✅
   - **5%** → wait 2 min → check health ✅
   - **20%** → wait 2 min → check health ✅
   - **50%** → wait 2 min → check health ✅
   - If any health gate fails → **automatic rollback to 0%**
5. **Slot Swap** – Promote staging to production (instant, zero-downtime)
6. **Rollback** – If anything fails, automatically revert

### Health Gates

At each traffic increment, the pipeline queries `/api/health` on both the staging slot and production. It checks:
- **Error rate** < 10%
- **Average latency** < 2000ms

If either threshold is breached, traffic is immediately reset to 0%.

## Demo App

A .NET 8 Web API serving a React (Vite) SPA:

| Endpoint | Purpose |
|----------|---------|
| `GET /api/health` | Returns error rate, latency, request count – used by telemetry gates |
| `GET /api/version` | Returns app version, slot name, machine name |
| `POST /api/simulate-error` | Enable ~30% error rate (for demonstrating rollback) |
| `DELETE /api/simulate-error` | Disable error simulation, reset counters |
| `GET /api/weatherforecast` | Sample API endpoint |
| `GET /` | React SPA frontend |

### Frontend

The React frontend shows:
- Current **version** and **slot name** (to visualize traffic shifting)
- **Health status** with error rate and latency metrics
- **Error simulation toggle** to trigger rollback during a demo
- **Weather forecast** (sample API data)

## Quick Start

### Prerequisites
- .NET 8 SDK
- Node.js 20+
- Azure CLI (for infrastructure)

### Run Locally

```bash
# Build the React frontend
cd src/MyApp/ClientApp
npm install
npm run build

# Run the .NET app
cd ../
dotnet run

# Open http://localhost:5000
```

### Provision Azure Infrastructure

```bash
chmod +x infra/setup.sh
./infra/setup.sh rg-deploy-demo myapp-deploy-demo westeurope
```

This creates:
- App Service Plan (Linux B1)
- App Service with .NET 8 runtime
- Staging deployment slot
- Application Insights

### Configure Pipeline

1. Create an Azure DevOps Service Connection to your subscription
2. Update `azure-pipelines.yml` variables:
   ```yaml
   azureServiceConnection: 'your-service-connection-name'
   resourceGroup: 'rg-deploy-demo'
   webAppName: 'myapp-deploy-demo'
   ```
3. Push to `main` to trigger the pipeline

### Demonstrate Rollback

1. Deploy the app normally (pipeline succeeds)
2. While the *next* deployment is in the Progressive Rollout stage:
   - Open the staging slot URL
   - Click **"💥 Enable Error Simulation"**
3. Watch the health gate fail and traffic automatically revert to 0%

## Project Structure

```
deployment-strategy/
├── azure-pipelines.yml          # Full CI/CD pipeline with gradual rollout
├── src/MyApp/
│   ├── MyApp.csproj             # .NET 8 Web API
│   ├── Program.cs               # API endpoints + health/version/error-sim
│   ├── ClientApp/               # React (Vite) frontend
│   │   ├── package.json
│   │   ├── vite.config.js
│   │   └── src/
│   │       ├── App.jsx
│   │       └── main.jsx
│   └── wwwroot/                 # Built React output (served as static files)
├── tests/e2e/
│   ├── package.json
│   ├── playwright.config.js
│   └── tests/
│       ├── api-health.spec.js   # API endpoint tests
│       └── frontend.spec.js     # Browser UI tests
└── infra/
    ├── setup.sh                 # Provision Azure resources
    └── teardown.sh              # Clean up resources
```

## Pipeline Stages

| Stage | Purpose | Gate |
|-------|---------|------|
| 🔨 Build | Compile .NET + React, package zip | - |
| 🚀 Deploy to Slot | Deploy to staging slot | Warm-up health check |
| 🎭 Playwright E2E | Browser + API tests on staging | All tests pass |
| 📈 Progressive Rollout | Shift traffic 1→5→20→50% | Health gate at each step |
| 🔄 Swap Slot | Promote staging → production | Post-swap health check |
| ⏪ Rollback | Revert on any failure | Auto-triggered |

## Customization

### Adjust Traffic Increments
```yaml
trafficIncrements: '1 5 20 50 100'  # Change to your preferred steps
```

### Adjust Stabilization Period
```yaml
stabilizeSeconds: '120'  # How long to wait between increments
```

### Adjust Health Thresholds
```yaml
maxErrorRatePercent: '10'   # Max acceptable error rate
maxAvgLatencyMs: '2000'     # Max acceptable average latency
```

## Tear Down

```bash
chmod +x infra/teardown.sh
./infra/teardown.sh rg-deploy-demo
```
