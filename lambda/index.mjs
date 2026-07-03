import { EC2Client, DescribeInstancesCommand } from "@aws-sdk/client-ec2";

console.log('Loading function');

const getInstanceId = (event) => {
    return event?.detail?.["instance-id"];
}

const fetchInstanceInfo = async (instanceId) => {
    const client = new EC2Client({ region: "us-east-1" });
    const command = new DescribeInstancesCommand({
        InstanceIds: [instanceId]
    });
    const response = await client.send(command);

    console.log("response", response);

    return response;
}

export const handler = async (event, context) => {
    console.log('event', event.detail);

    const instanceId = getInstanceId(event);

    if (!instanceId) {
        throw new Error("Invalid event: No instance or instaceId given");
    }

    await fetchInstanceInfo(instanceId);
};
