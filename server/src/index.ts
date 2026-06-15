import "dotenv/config";
import http from "node:http";
import type { Gender } from "../generated/prisma/client";
import { prisma } from "../lib/prisma";

type UserInput = {
  first_name?: unknown;
  last_name?: unknown;
  email?: unknown;
  gender?: unknown;
  phone?: unknown;
};

const port = Number(process.env.PORT ?? 3000);
const corsOrigin = process.env.CORS_ORIGIN ?? "http://localhost:5173";
const validGenders = new Set<Gender>(["MALE", "FEMALE", "OTHER"]);

function setCommonHeaders(response: http.ServerResponse) {
  response.setHeader("Access-Control-Allow-Origin", corsOrigin);
  response.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");
  response.setHeader("Content-Type", "application/json; charset=utf-8");
}

function sendJson(
  response: http.ServerResponse,
  statusCode: number,
  payload: unknown,
) {
  setCommonHeaders(response);
  response.writeHead(statusCode);
  response.end(JSON.stringify(payload));
}

function readRequestBody(request: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];

    request.on("data", (chunk: Buffer) => {
      chunks.push(chunk);
    });

    request.on("end", () => {
      resolve(Buffer.concat(chunks).toString("utf8"));
    });

    request.on("error", reject);
  });
}

function isString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

const server = http.createServer(async (request, response) => {
  if (!request.url || !request.method) {
    sendJson(response, 400, { error: "Bad request" });
    return;
  }

  if (request.method === "OPTIONS") {
    setCommonHeaders(response);
    response.writeHead(204);
    response.end();
    return;
  }

  if (request.url === "/health") {
    sendJson(response, 200, { status: "ok" });
    return;
  }

  if (request.url === "/api/users" && request.method === "GET") {
    const users = await prisma.user.findMany({ orderBy: { id: "asc" } });
    sendJson(response, 200, { data: users });
    return;
  }

  if (request.url === "/api/users" && request.method === "POST") {
    let body: UserInput;

    try {
      body = JSON.parse(await readRequestBody(request)) as UserInput;
    } catch {
      sendJson(response, 400, { error: "Request body must be valid JSON" });
      return;
    }

    const { first_name, last_name, email, gender, phone } = body;
    const normalizedGender = gender as Gender;

    if (
      !isString(first_name) ||
      !isString(last_name) ||
      !isString(email) ||
      !isString(phone) ||
      !isString(gender) ||
      !validGenders.has(normalizedGender)
    ) {
      sendJson(response, 400, {
        error:
          "first_name, last_name, email, phone, and gender (MALE, FEMALE, OTHER) are required",
      });
      return;
    }

    const user = await prisma.user.create({
      data: {
        first_name,
        last_name,
        email,
        gender: normalizedGender,
        phone,
      },
    });

    sendJson(response, 201, { data: user });
    return;
  }

  sendJson(response, 404, { error: "Not found" });
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Server is running on http://localhost:${port}`);
});

async function shutdown(signal: string) {
  console.log(`Received ${signal}, shutting down...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});