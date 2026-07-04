import { EC2Client, DescribeInstancesCommand } from "@aws-sdk/client-ec2";
import { Route53Client, ChangeResourceRecordSetsCommand } from "@aws-sdk/client-route-53"

const getInstanceId = (event) => {
    return event?.detail?.["instance-id"];
}

const fetchInstancePublicDnsName = async (instanceId) => {
    console.log(`***INFO: about to get instance info for instance ${instanceId}***`);
    const client = new EC2Client({ region: "us-east-1" });
    const command = new DescribeInstancesCommand({
        InstanceIds: [instanceId]
    });
    const response = await client.send(command);

    return response.Reservations[0].Instances[0].PublicDnsName;
}

const updateInstanceRoute53Record = async (instanceId, publicDomainName) => {
  console.log(`***INFO: about to update dns record for domain ${publicDomainName}, instance ${instanceId}***`);
  const client = new Route53Client({ region: "us-east-1" });
  const input = {
      ChangeBatch: {
        Changes: [
          {
            Action: "UPSERT",
            ResourceRecordSet: {
              Name: "test-n8n.briefee.com",
              Type: "CNAME",
              TTL: 300,
              ResourceRecords: [
                {
                  Value: `${publicDomainName}.`,
                },
              ],
            }
          }
        ],
        Comment: `Updated by Lambda for instance ${instanceId}`,
      },
      HostedZoneId: process.env.HOSTED_ZONE_IDS.split(',')[0].trim() // todo: update to handle multiple hosted zones if needed
  };
  const command = new ChangeResourceRecordSetsCommand(input);
  const response = await client.send(command);

  console.log(response);
}

export const handler = async (event, context) => {
    console.log('event', event.detail);

    const instanceId = getInstanceId(event);

    if (!instanceId) {
        throw new Error("Invalid event: No instance or instaceId given");
    }

    const instanceDnsName = await fetchInstancePublicDnsName(instanceId);
    await updateInstanceRoute53Record(instanceId, instanceDnsName);

    console.log(`***INFO: got public domain ${instanceDnsName} for instance ${instanceId}***`);
};
