import { z } from "zod";

const title = z.string().trim().min(1, "Title can't be empty.").max(200, "Title can be at most 200 characters.");
/** TipTap JSON: shape-checked here, schema-checked on the server (api/src/services/content.ts). */
const docJson = z.object({ type: z.literal("doc") }).passthrough();

export const sessionBody = z.object({ userId: z.string().min(1) });

export const createDocumentBody = z.object({ title: title.optional() });

export const patchDocumentBody = z
  .object({
    title: title.optional(),
    content: docJson.optional(),
    baseVersion: z.number().int().min(1).optional(),
  })
  .refine((b) => b.title !== undefined || b.content !== undefined, { message: "Send a title or content." })
  .refine((b) => b.content === undefined || b.baseVersion !== undefined, {
    message: "baseVersion is required with content.",
    path: ["baseVersion"],
  });

export const importDocumentBody = z.object({
  title: z.string().trim().max(500).transform((t) => t.slice(0, 200) || "Imported document"),
  content: docJson,
  sourceType: z.enum(["txt", "md", "docx", "html"]),
});

export const listQuery = z.object({
  scope: z.enum(["owned", "shared"]),
  q: z.string().trim().max(100).optional(),
});

export const shareBody = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email."),
  role: z.enum(["viewer", "editor"]),
});

export type CreateDocumentBody = z.infer<typeof createDocumentBody>;
export type PatchDocumentBody = z.infer<typeof patchDocumentBody>;
export type ImportDocumentBody = z.infer<typeof importDocumentBody>;
export type ShareBody = z.infer<typeof shareBody>;
