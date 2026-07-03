#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib/core';
import { UpdateRoute53DomainsForEc2InstancesStack } from '../lib/update-route53-domains-for-ec2-instances-stack';

const app = new cdk.App();
new UpdateRoute53DomainsForEc2InstancesStack(app, 'UpdateRoute53DomainsForEc2InstancesStack', {
  /* If you don't specify 'env', this stack will be environment-agnostic.
   * Account/Region-dependent features and context lookups will not work,
   * but a single synthesized template can be deployed anywhere. */

  /* Uncomment the next line to specialize this stack for the AWS Account
   * and Region that are implied by the current CLI configuration. */
  // env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: process.env.CDK_DEFAULT_REGION },

  /* Uncomment the next line if you know exactly what Account and Region you
   * want to deploy the stack to. */
  // env: { account: '123456789012', region: 'us-east-1' },

  /* For more information, see https://docs.aws.amazon.com/cdk/latest/guide/environments.html */
});
