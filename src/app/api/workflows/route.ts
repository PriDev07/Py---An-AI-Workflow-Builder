import { NextResponse } from "next/server";
// Recompile trigger touch 2
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/user";
import { z } from "zod";

const createWorkflowSchema = z.object({
  name: z.string().min(1).default("Untitled Workflow"),
});

export async function GET() {
  try {
    const user = await getOrCreateUser();
    const workflows = await prisma.workflow.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
    });
    return NextResponse.json(workflows);
  } catch (error: any) {
    console.error("GET /api/workflows error:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getOrCreateUser();
    
    let body = {};
    try {
      body = await req.json();
    } catch (e) {
      // empty body is fine
    }

    const validated = createWorkflowSchema.parse(body);

    const defaultNodes = [
      {
        id: "request-inputs",
        type: "requestInputs",
        position: { x: 50, y: 150 },
        data: {
          label: "Request Inputs",
          fields: [
            {
              id: "field-text-1",
              name: "text_field",
              type: "text_field",
              value: "Product: Wireless Bluetooth Headphones. Features: Noise cancellation, 30-hour battery, foldable design.",
            },
            {
              id: "field-image-1",
              name: "image_field",
              type: "image_field",
              value: "",
            },
          ],
        },
        deletable: false,
      },
      {
        id: "response",
        type: "response",
        position: { x: 1250, y: 250 },
        data: {
          label: "Response",
          results: {},
        },
        deletable: false,
      },
    ];

    const workflow = await prisma.workflow.create({
      data: {
        userId: user.id,
        name: validated.name,
        nodes: defaultNodes,
        edges: [],
      },
    });

    return NextResponse.json(workflow);
  } catch (error: any) {
    console.error("POST /api/workflows error:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
