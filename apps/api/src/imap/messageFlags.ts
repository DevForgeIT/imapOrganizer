import { withImap, type ImapConnOpts } from "./client.js";

/**
 * Update \\Seen / \\Flagged on the IMAP server for one UID.
 * Not gated by IMAP_WRITE_ENABLED (flag updates are not organize/delete).
 */
export async function setMessageFlagsOnImap(input: {
  conn: ImapConnOpts;
  imapFolder: string;
  imapUid: number;
  seen?: boolean;
  flagged?: boolean;
}): Promise<void> {
  if (!Number.isFinite(input.imapUid) || input.imapUid <= 0) {
    throw new Error("Invalid IMAP UID");
  }
  if (input.seen === undefined && input.flagged === undefined) return;

  const path = input.imapFolder?.trim() || "INBOX";

  await withImap(input.conn, async (client) => {
    const lock = await client.getMailboxLock(path, { readOnly: false });
    try {
      if (input.seen === true) {
        await client.messageFlagsAdd(input.imapUid, ["\\Seen"], { uid: true });
      } else if (input.seen === false) {
        await client.messageFlagsRemove(input.imapUid, ["\\Seen"], {
          uid: true,
        });
      }
      if (input.flagged === true) {
        await client.messageFlagsAdd(input.imapUid, ["\\Flagged"], {
          uid: true,
        });
      } else if (input.flagged === false) {
        await client.messageFlagsRemove(input.imapUid, ["\\Flagged"], {
          uid: true,
        });
      }
    } finally {
      lock.release();
    }
  });
}
