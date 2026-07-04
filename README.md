# update-route53-domains-for-ec2-instances

CDK stack that deploys a Lambda function reacting to EC2 state-change events to update CNAME records in Route53.

## Architecture

1. **EventBridge** detects EC2 instance state changes to `running`.
2. **Lambda** (Node 24, ESM, AWS SDK v3) is triggered on each event.
3. The Lambda decodes `INSTANCES_DATA_BASE64`, checks if the event instance is in the configured list, fetches its `PublicDnsName` via `DescribeInstances`, and **UPSERTs** a CNAME record in Route53 pointing to the instance's public DNS name.

## Prerequisites

- Node 24+
- An AWS account with credentials configured
- CDK CLI (`npx cdk` is used directly)

## Setup

### 1. Environment variables

Create a `.env` file in the project root:

```env
INSTANCES_DATA_BASE64=<base64 of JSON array>
```

The `INSTANCES_DATA_BASE64` variable holds an **array of instances** that the Lambda will evaluate. Each instance must have the following fields:

| Field          | Description                                      |
| -------------- | ------------------------------------------------ |
| `instanceId`   | EC2 instance ID (e.g. `i-0abcd1234efgh5678`)    |
| `domainName`   | Domain name for the CNAME (e.g. `api.example.com`) |
| `hostedZoneId` | Route53 hosted zone ID (e.g. `Z1234567890ABC`)  |

JSON format before encoding:

```json
[
  {
    "instanceId": "i-0abcd1234efgh5678",
    "domainName": "api.example.com",
    "hostedZoneId": "Z1234567890ABC"
  }
]
```

To generate the variable value from the terminal:

```bash
echo -n '[{"instanceId":"i-0abcd1234efgh5678","domainName":"api.example.com","hostedZoneId":"Z1234567890ABC"}]' | base64
```

> **Important**: `.env` is read at **synth time** (stack constructor), not at deploy time. If it is missing or malformed, `cdk synth` and `cdk deploy` will fail.

### 2. Install dependencies

```bash
npm install
```

## Commands

| Command | Description |
|---------|-------------|
| `npm run build` | Compile TypeScript (`tsc`) |
| `npm run test` | Run tests with Jest |
| `npx cdk synth` | Synthesize CloudFormation template |
| `npx cdk diff`  | Compare deployed stack with local |
| `npx cdk deploy` | Deploy stack to AWS |
| `npx cdk destroy` | Delete stack from AWS |

## Deployment

```bash
# 1. Configure .env (see section above)

# 2. Verify the generated template
npx cdk synth

# 3. Check differences with what's deployed (if any)
npx cdk diff

# 4. Deploy
npx cdk deploy
```

## Notes

- The Lambda hardcodes the **us-east-1** region.
- The stack does not specify `env`, so it is environment-agnostic. To deploy to a specific account/region, uncomment `env` in `bin/update-route53-domains-for-ec2-instances.ts`.
- `*.js` and `*.d.ts` files are generated on compilation but are gitignored; the stack runs via `ts-node`, not from compiled JS.
