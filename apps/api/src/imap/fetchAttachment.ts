import { simpleParser } from "mailparser";
import { withImap, type ImapConnOpts } from "./client.js";

export type FetchedAttachment = {
  filename: string;
  contentType: string;
  content: Buffer;
};

/**
 * Re-fetch a message by UID and return one attachment by mailparser index.
 */
export async function fetchAttachmentByIndex(input: {
  conn: ImapConnOpts;
  imapFolder: string;
  imapUid: number;
  index: number;
}): Promise<FetchedAttachment> {
  if (!Number.isFinite(input.imapUid) || input.imapUid <= 0) {
    throw new Error("Invalid IMAP UID");
  }
  if (!Number.isInteger(input.index) || input.index < 0) {
    throw new Error("Invalid attachment index");
  }

  const path = input.imapFolder?.trim() || "INBOX";

  return withImap(input.conn, async (client) => {
    const lock = await client.getMailboxLock(path, { readOnly: true });
    try {
      let source: Buffer | null = null;
      for await (const msg of client.fetch(
        String(input.imapUid),
        { uid: true, source: true },
        { uid: true },
      )) {
        if (msg.source) {
          source = Buffer.isBuffer(msg.source)
            ? msg.source
            : Buffer.from(msg.source);
        }
      }
      if (!source) {
        throw new Error("Message source not found on IMAP");
      }

      const parsed = await simpleParser(source);
      const list = parsed.attachments ?? [];
      const att = list[input.index];
      if (!att) {
        throw new Error("Attachment not found");
      }

      const content = Buffer.isBuffer(att.content)
        ? att.content
        : Buffer.from(att.content);

      return {
        filename: att.filename?.trim() || `attachment-${input.index + 1}`,
        contentType: att.contentType || "application/octet-stream",
        content,
      };
    } finally {
      lock.release();
    }
  });
}
