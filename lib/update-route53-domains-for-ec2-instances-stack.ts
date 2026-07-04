import * as dotenv from 'dotenv';
dotenv.config();

import * as cdk from 'aws-cdk-lib/core';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import * as events from 'aws-cdk-lib/aws-events';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import * as path from 'path';
import { Instance, InstancesData } from '../types';
// import * as sqs from 'aws-cdk-lib/aws-sqs';

const base64String = process.env.INSTANCES_DATA_BASE64;
const jsonString = Buffer.from(base64String || '', 'base64').toString('utf-8');
const instancesArr: InstancesData = JSON.parse(jsonString);
const hostedZoneIds = instancesArr.map((instance: Instance) => instance.hostedZoneId);

if (!hostedZoneIds) {
  throw new Error("No hosted zones provided.");
}

const hostedZoneArns = hostedZoneIds
  .filter((id): id is string => !!id)
  .map(id => `arn:aws:route53:::hostedzone/${id}`);

export class UpdateRoute53DomainsForEc2InstancesStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // lambda function to monitor EC2 instances and update Route53 domains
    const monitorLambda = new lambda.Function(this, 'Ec2MonitorFunction', {
      runtime: lambda.Runtime.NODEJS_24_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda')), // directory route
      environment: {
        APP_ENV: 'production',
        INSTANCES_DATA_BASE64: process.env.INSTANCES_DATA_BASE64 || '',
      }
    });

    // Add policies to the Lambda function to allow it to describe EC2 instances
    monitorLambda.addToRolePolicy(new iam.PolicyStatement({
      actions: ['ec2:DescribeInstances'],
      resources: ['*'], // DescribeInstances does not support resource-level permissions, so we use '*' here
      effect: iam.Effect.ALLOW,
    }));

    if (hostedZoneArns.length > 0) {
      monitorLambda.addToRolePolicy(new iam.PolicyStatement({
        actions: ['route53:ChangeResourceRecordSets'],
        resources: hostedZoneArns,
        effect: iam.Effect.ALLOW,
      }));
    }

    monitorLambda.addToRolePolicy(new iam.PolicyStatement({
      actions: ['route53:ListHostedZones'],
      resources: ['*'],
      effect: iam.Effect.ALLOW,
    }));

    // EventBridge rule to trigger the Lambda function when an EC2 instance changes state to 'running'
    const ec2Rule = new events.Rule(this, 'Ec2RunningRule', {
      eventPattern: {
        source: ['aws.ec2'],
        detailType: ['EC2 Instance State-change Notification'],
        detail: {
          state: ['running']
        }
      }
    });

    // Connect the EventBridge rule to the Lambda function
    ec2Rule.addTarget(new targets.LambdaFunction(monitorLambda));
  }
}
