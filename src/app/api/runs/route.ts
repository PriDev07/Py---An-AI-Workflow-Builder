import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/user";
import { z } from "zod";
import { auth as triggerAuth, tasks } from "@trigger.dev/sdk/v3";

const createRunSchema = z.object({
  workflowId: z.string().min(1),
  scope: z.enum(["FULL", "PARTIAL", "SINGLE"]),
  inputs: z.record(z.string(), z.any()).default({}),
  targetNodeIds: z.array(z.string()).optional(),
});

export async function GET(req: Request) {
  try {
    const user = await getOrCreateUser();
    const { searchParams } = new URL(req.url);
    const workflowId = searchParams.get("workflowId");

    if (!workflowId) {
      return NextResponse.json({ error: "workflowId is required" }, { status: 400 });
    }

    // Verify ownership
    const workflow = await prisma.workflow.findUnique({
      where: {
        id: workflowId,
        userId: user.id,
      },
    });

    if (!workflow) {
      return NextResponse.json({ error: "Workflow not found" }, { status: 404 });
    }

    const runs = await prisma.workflowRun.findMany({
      where: { workflowId },
      orderBy: { startedAt: "desc" },
    });

    return NextResponse.json(runs);
  } catch (error: any) {
    console.error("GET /api/runs error:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getOrCreateUser();
    const body = await req.json();

    const validated = createRunSchema.parse(body);

    // Verify ownership and fetch layout
    const workflow = await prisma.workflow.findUnique({
      where: {
        id: validated.workflowId,
        userId: user.id,
      },
    });

    if (!workflow) {
      return NextResponse.json({ error: "Workflow not found or access denied" }, { status: 404 });
    }

    // Parse workflow nodes and edges
    const nodes = (workflow.nodes as any[]) || [];
    const edges = (workflow.edges as any[]) || [];

    // Initialize nodeResults in DB
    const initialNodeResults: Record<string, any> = {};
    nodes.forEach((n) => {
      initialNodeResults[n.id] = {
        status: "IDLE",
        inputs: {},
        outputs: {},
        duration: 0,
      };
    });

    // Create a database entry for the run
    const dbRun = await prisma.workflowRun.create({
      data: {
        workflowId: validated.workflowId,
        status: "RUNNING",
        scope: validated.scope,
        startedAt: new Date(),
        nodeResults: initialNodeResults,
      },
    });

    console.log(`Created database WorkflowRun entry ${dbRun.id}`);

    // Generate Trigger.dev public access token so the client can subscribe to real-time events
    let publicAccessToken = "";
    try {
      const tokenResult = await triggerAuth.createPublicToken({
        scopes: {
          read: {
            runs: true, // Allow client to read run details
          },
        },
      });
      publicAccessToken = tokenResult;
    } catch (tokenError) {
      console.error("Failed to generate Trigger.dev public access token:", tokenError);
      // Fallback or continue if local development keys are used
    }

    // Trigger the background orchestrator task
    let triggerRunId = "";
    try {
      const triggerRun = await tasks.trigger("run-workflow", {
        runId: dbRun.id,
        workflowId: validated.workflowId,
        nodes,
        edges,
        inputs: validated.inputs,
        scope: validated.scope,
        targetNodeIds: validated.targetNodeIds,
      });
      triggerRunId = triggerRun.id;

      // Update the run with the Trigger.dev run ID
      await prisma.workflowRun.update({
        where: { id: dbRun.id },
        data: { triggerRunId },
      });
      
      console.log(`Triggered run-workflow task in Trigger.dev: run ID = ${triggerRunId}`);
    } catch (triggerError: any) {
      console.error("Failed to trigger run-workflow task in Trigger.dev:", triggerError);
      
      // Update database status to FAILED since task failed to trigger
      await prisma.workflowRun.update({
        where: { id: dbRun.id },
        data: {
          status: "FAILED",
          nodeResults: {
            error: "Failed to trigger background task in Trigger.dev: " + (triggerError.message || String(triggerError)),
          },
        },
      });

      return NextResponse.json(
        { error: "Trigger.dev execution failed to start", details: triggerError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      runId: dbRun.id,
      triggerRunId,
      publicAccessToken,
      status: "RUNNING",
    });
  } catch (error: any) {
    console.error("POST /api/runs error:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
