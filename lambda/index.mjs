import { EC2Client, DescribeInstancesCommand } from "@aws-sdk/client-ec2";
import { Route53Client, ChangeResourceRecordSetsCommand } from "@aws-sdk/client-route-53"

const decodeInstanceData = () => {
  const base64String = process.env.INSTANCES_DATA_BASE64;
  const jsonString = Buffer.from(base64String, 'base64').toString('utf-8');
  const instancesArr = JSON.parse(jsonString);

  console.log(`*** INFO: instances to check: ***`);
  console.log(instancesArr);

  return instancesArr;
}

const getInstanceId = (event) => {
    return event?.detail?.["instance-id"];
}

const fetchInstancePublicDomainName = async (instanceId) => {
    console.log(`***INFO: about to get instance info for instance ${instanceId}***`);
    const client = new EC2Client({ region: "us-east-1" });
    const command = new DescribeInstancesCommand({
        InstanceIds: [instanceId]
    });
    const response = await client.send(command);

    return response.Reservations[0].Instances[0].PublicDnsName;
}

const updateInstanceRoute53Record = async (instanceData, lambdaFunctionName) => {
  const { instanceId, publicDomainName, domainName, hostedZoneId } = instanceData;

  console.log(`***INFO: about to update dns record for domain ${domainName}, instance ${instanceId}, to point at ${publicDomainName}***`);
  
  const client = new Route53Client({ region: "us-east-1" });
  const input = {
      ChangeBatch: {
        Changes: [
          {
            Action: "UPSERT",
            ResourceRecordSet: {
              Name: domainName,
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
        Comment: `Updated by Lambda ${lambdaFunctionName} for instance ${instanceId}`,
      },
      HostedZoneId: hostedZoneId
  };
  const command = new ChangeResourceRecordSetsCommand(input);
  
  await client.send(command);
}

export const handler = async (event, context) => {
    const instancesToCheck = decodeInstanceData();
    const instanceId = getInstanceId(event);
    const eventInstanceIsWithinConfiugredInstances = instancesToCheck.some(item => item.instanceId === instanceId);

    if (!eventInstanceIsWithinConfiugredInstances) {
        console.log(`***INFO: event instance ${event.detail["instance-id"]} is not within the configured instances list. Skipping ***`);
        return;
    }

    if (!instanceId) {
        throw new Error("Invalid event: No instance or instaceId given");
    }

    const instance = instancesToCheck.find(item => item.instanceId === instanceId);
    const instancePublicDomainName = await fetchInstancePublicDomainName(instance.instanceId);

    instance.publicDomainName = instancePublicDomainName;

    await updateInstanceRoute53Record(instance, context.functionName);
};
