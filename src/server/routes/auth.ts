import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { db } from '../../db';
import { passwordResetTokens, users } from '../../db/schema';
import { and, eq, gt, sql } from 'drizzle-orm';
import { signToken, verifyToken } from '../middleware/auth';
import { hash, verify } from '@node-rs/argon2';
import { createHash, randomBytes } from 'node:crypto';
import { sendSmtpEmail } from '../email/smtp';

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

const resetRequestSchema = z.object({ email: z.string().trim().toLowerCase().email() });
const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8, 'Mật khẩu phải có ít nhất 8 ký tự'),
});
const resetTokenHash = (token: string) => createHash('sha256').update(token).digest('hex');

export const authRoute = new Hono()
  .post('/password-reset/request', zValidator('json', resetRequestSchema), async (c) => {
    if (!db) return c.json({ error: 'Database not available' }, 503);
    const { email } = c.req.valid('json');
    const matches = await db.select({ id: users.id, email: users.email }).from(users)
      .where(sql`lower(trim(${users.email})) = ${email}`).limit(2);

    // Always return the same response, including for unknown email addresses.
    if (matches.length === 1) {
      const user = matches[0];
      const token = randomBytes(32).toString('base64url');
      const tokenHash = resetTokenHash(token);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
      await db.transaction(async (tx) => {
        await tx.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, user.id));
        await tx.insert(passwordResetTokens).values({ userId: user.id, tokenHash, expiresAt });
      });
      const origin = process.env.APP_URL?.trim() || new URL(c.req.url).origin;
      const link = `${origin.replace(/\/$/, '')}/reset-password?token=${encodeURIComponent(token)}`;
      try {
        await sendSmtpEmail({
          to: user.email,
          subject: 'Đặt lại mật khẩu quản trị',
          text: `Bạn đã yêu cầu đặt lại mật khẩu. Mở liên kết sau trong vòng 1 giờ để tạo mật khẩu mới:\n\n${link}\n\nNếu bạn không yêu cầu, hãy bỏ qua email này.`,
        });
      } catch (error) {
        await db.delete(passwordResetTokens).where(eq(passwordResetTokens.tokenHash, tokenHash));
        console.error('[Password reset email]', error);
        return c.json({ error: 'Không thể gửi email đặt lại mật khẩu. Vui lòng thử lại sau.' }, 503);
      }
    }
    return c.json({ message: 'Nếu email được đăng ký, liên kết đặt lại mật khẩu sẽ được gửi.' });
  })
  .post('/password-reset/confirm', zValidator('json', resetPasswordSchema), async (c) => {
    if (!db) return c.json({ error: 'Database not available' }, 503);
    const { token, password } = c.req.valid('json');
    const tokenHash = resetTokenHash(token);
    const now = new Date();
    const [reset] = await db.select({ id: passwordResetTokens.id, userId: passwordResetTokens.userId })
      .from(passwordResetTokens)
      .where(and(eq(passwordResetTokens.tokenHash, tokenHash), gt(passwordResetTokens.expiresAt, now)))
      .limit(1);
    if (!reset) return c.json({ error: 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.' }, 400);

    const passwordHash = await hash(password);
    const updated = await db.transaction(async (tx) => {
      const [consumed] = await tx.delete(passwordResetTokens)
        .where(and(eq(passwordResetTokens.id, reset.id), gt(passwordResetTokens.expiresAt, now)))
        .returning({ userId: passwordResetTokens.userId });
      if (!consumed) return false;
      await tx.update(users).set({ passwordHash }).where(eq(users.id, consumed.userId));
      await tx.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, consumed.userId));
      return true;
    });
    if (!updated) return c.json({ error: 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.' }, 400);
    return c.json({ message: 'Mật khẩu đã được cập nhật. Bạn có thể đăng nhập bằng mật khẩu mới.' });
  })
  .post('/login', zValidator('json', loginSchema), async (c) => {
    if (!db) {
      return c.json({ error: 'Database not available' }, 503);
    }

    const { email, password } = c.req.valid('json');

    const matches = await db
      .select({ id: users.id, email: users.email, passwordHash: users.passwordHash, role: users.role })
      .from(users)
      .where(sql`lower(trim(${users.email})) = ${email}`).limit(2);

    const user = matches.length === 1 ? matches[0] : undefined;
    if (!user) {
      return c.json({ error: 'Invalid email or password' }, 401);
    }

    const valid = await verify(user.passwordHash, password);
    if (!valid) {
      return c.json({ error: 'Invalid email or password' }, 401);
    }

    const token = await signToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return c.json({ token, user: { id: user.id, email: user.email, role: user.role } });
  })
  .get('/me', async (c) => {
    if (!db) {
      return c.json({ error: 'Database not available' }, 503);
    }

    const authHeader = c.req.header('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return c.json({ error: 'Missing or invalid authorization header' }, 401);
    }

    const token = authHeader.slice(7);
    const payload = await verifyToken(token);
    if (!payload) {
      return c.json({ error: 'Invalid or expired token' }, 401);
    }

    const [user] = await db
      .select({ id: users.id, email: users.email, role: users.role })
      .from(users)
      .where(eq(users.id, payload.sub));

    if (!user) {
      return c.json({ error: 'User not found' }, 401);
    }

    return c.json({ user: { id: user.id, email: user.email, role: user.role } });
  })
  .post('/logout', async (c) => {
    return c.json({ ok: true });
  });
