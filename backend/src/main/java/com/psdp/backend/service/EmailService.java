package com.psdp.backend.service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import jakarta.mail.internet.MimeMessage;

@Service
public class EmailService {
    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private static final DateTimeFormatter WHEN_FMT =
            DateTimeFormatter.ofPattern("EEE, MMM d yyyy · h:mm a", Locale.ENGLISH);

    @Autowired
    private JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String fromAddress;

    @Value("${app.frontend.url:http://localhost:5173}")
    private String frontendUrl;

    public void sendOTP(String email, String otp) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(email);
        message.setSubject("Programming Skill Development Platform - OTP Verification");
        message.setText(
                "Hello,\n\n"
              + "Your OTP for email verification is: " + otp + "\n\n"
              + "This OTP is valid for 5 minutes.\n\n"
              + "Do not share this OTP with anyone.\n\n"
              + "Regards,\n"
              + "Programming Skill Development Platform"
        );
        mailSender.send(message);
    }

    /**
     * Beautiful HTML invite for a contest room (room code + secret join code + schedule).
     */
    public void sendContestInvite(
            String toEmail,
            String recipientName,
            String roomName,
            String roomCode,
            String secretCode,
            String hostName,
            LocalDateTime scheduledStart,
            Integer durationMinutes,
            String customMessage,
            boolean isReminder) {
        String subject = (isReminder ? "Reminder: " : "You're invited: ")
                + safe(roomName) + " · CodeArena Contest";
        String joinUrl = trimSlash(frontendUrl) + "/contests/join/" + encodePath(roomCode);
        String when = scheduledStart != null
                ? scheduledStart.format(WHEN_FMT)
                : "Starts when the host begins the contest";
        String duration = durationMinutes != null ? durationMinutes + " minutes" : "TBD";
        String secretBlock = (secretCode != null && !secretCode.isBlank())
                ? secretCode.trim()
                : "Not required (public room)";
        String note = customMessage != null && !customMessage.isBlank()
                ? customMessage.trim()
                : "Get ready — join early so you are in the lobby when the contest starts.";

        String html = buildContestInviteHtml(
                recipientName,
                roomName,
                roomCode,
                secretBlock,
                hostName,
                when,
                duration,
                note,
                joinUrl,
                isReminder);

        String plain = buildContestInvitePlain(
                recipientName, roomName, roomCode, secretBlock, hostName, when, duration, note, joinUrl);

        sendHtml(toEmail, subject, html, plain);
    }

    /**
     * Professional shortlist email for qualified candidates.
     */
    public void sendShortlistEmail(
            String toEmail,
            String recipientName,
            String assessmentName,
            String organizationName) {
        String subject = "Congratulations! You've been shortlisted for " + safe(assessmentName);
        String org = organizationName != null ? organizationName : "CodeArena";
        String name = (recipientName != null && !recipientName.isBlank()) ? recipientName.trim() : "Candidate";

        String html = """
            <!DOCTYPE html>
            <html lang="en"><head><meta charset="UTF-8"/><title>%s</title></head>
            <body style="margin:0;padding:0;background:#0b1020;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#e8ecf8;">
              <table width="100%%" cellpadding="0" cellspacing="0" style="padding:32px 12px;">
                <tr><td align="center">
                  <table width="100%%" style="max-width:560px;background:#12182b;border-radius:20px;border:1px solid #2a3558;overflow:hidden;">
                    <tr><td style="background:linear-gradient(135deg,#059669,#10b981,#34d399);padding:32px 32px 28px;text-align:center;">
                      <div style="font-size:48px;margin-bottom:8px;">🎉</div>
                      <h1 style="margin:0;font-size:26px;color:#fff;">Congratulations!</h1>
                      <p style="margin:10px 0 0;color:rgba(255,255,255,0.92);font-size:16px;line-height:1.5;">
                        You have successfully qualified in the assessment.
                      </p>
                    </td></tr>
                    <tr><td style="padding:28px 32px;">
                      <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#d7def5;">
                        Hi <strong style="color:#fff;">%s</strong>,
                      </p>
                      <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#b8c2e0;">
                        We are pleased to inform you that based on your performance in
                        <strong style="color:#a5b4fc;">%s</strong>, you have been
                        <strong style="color:#34d399;">shortlisted for the next round</strong>.
                      </p>
                      <div style="background:#152038;border-left:4px solid #10b981;border-radius:10px;padding:16px 18px;margin:0 0 20px;">
                        <p style="margin:0;font-size:15px;line-height:1.55;color:#c7d2fe;">
                          Our recruitment team will contact you shortly with further details about the next steps.
                        </p>
                      </div>
                      <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#b8c2e0;">
                        Thank you for participating in <strong style="color:#a5b4fc;">CodeArena</strong>.
                        We appreciate your effort and wish you the best for the upcoming round.
                      </p>
                      <hr style="border:none;border-top:1px solid #243056;margin:0 0 16px;"/>
                      <p style="margin:0;font-size:13px;line-height:1.55;color:#6b7aa3;text-align:center;">
                        This email was sent by <strong style="color:#8b9bc7;">%s</strong> via CodeArena.<br/>
                        © CodeArena · Programming Skill Development Platform
                      </p>
                    </td></tr>
                  </table>
                </td></tr>
              </table>
            </body></html>
            """.formatted(
                escape(subject),
                escape(name),
                escape(assessmentName),
                escape(org));

        String plain = """
            Congratulations %s!

            You have successfully qualified in the assessment.
            You have been shortlisted for the next round.

            Assessment: %s
            Organization: %s

            Our recruitment team will contact you shortly.

            Thank you for participating in CodeArena.
            """.formatted(name, assessmentName, org);

        sendHtml(toEmail, subject, html, plain);
    }

    public void sendAssessmentInvite(
            String toEmail,
            String organizationName,
            String assessmentName,
            LocalDateTime windowStart,
            LocalDateTime windowEnd,
            Integer durationMinutes,
            String publicCode,
            String secretCode,
            String instructions,
            String supportContact) {
        String subject = "Invitation to " + safe(assessmentName);
        String joinUrl = trimSlash(frontendUrl) + "/assessments/join/" + encodePath(publicCode);
        String window = formatWindow(windowStart, windowEnd);
        String duration = durationMinutes != null ? durationMinutes + " minutes" : "TBD";
        String org = organizationName != null ? organizationName : "Organization";
        String instr = instructions != null && !instructions.isBlank()
                ? instructions.trim()
                : "Join using your email and secret code. Do not share your code with anyone.";
        String support = supportContact != null && !supportContact.isBlank()
                ? supportContact.trim()
                : "support@codearena.app";

        String html = """
            <!DOCTYPE html>
            <html lang="en"><head><meta charset="UTF-8"/><title>%s</title></head>
            <body style="margin:0;padding:0;background:#0b1020;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#e8ecf8;">
              <table width="100%%" cellpadding="0" cellspacing="0" style="padding:32px 12px;">
                <tr><td align="center">
                  <table width="100%%" style="max-width:600px;background:#12182b;border-radius:20px;border:1px solid #2a3558;overflow:hidden;">
                    <tr><td style="background:linear-gradient(135deg,#4f46e5,#7c3aed,#06b6d4);padding:28px 32px;">
                      <div style="font-size:12px;letter-spacing:1.6px;text-transform:uppercase;font-weight:700;">CodeArena Assessment</div>
                      <h1 style="margin:10px 0 0;font-size:24px;color:#fff;">%s</h1>
                      <p style="margin:8px 0 0;color:rgba(255,255,255,0.9);">%s</p>
                    </td></tr>
                    <tr><td style="padding:28px 32px;">
                      <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#b8c2e0;">
                        You have been invited to take a coding assessment on <strong style="color:#fff;">CodeArena</strong>.
                      </p>
                      <table width="100%%" style="border-collapse:separate;border-spacing:0 10px;">
                        <tr><td style="background:#1a2340;border:1px solid #31406b;border-radius:14px;padding:14px 16px;">
                          <div style="font-size:11px;text-transform:uppercase;color:#8b9bc7;font-weight:700;">Organization</div>
                          <div style="margin-top:6px;font-size:17px;font-weight:700;color:#f8fafc;">%s</div>
                        </td></tr>
                        <tr><td style="background:#1a2340;border:1px solid #31406b;border-radius:14px;padding:14px 16px;">
                          <div style="font-size:11px;text-transform:uppercase;color:#8b9bc7;font-weight:700;">Assessment window</div>
                          <div style="margin-top:6px;font-size:16px;font-weight:700;color:#f8fafc;">%s</div>
                        </td></tr>
                        <tr><td style="background:#1a2340;border:1px solid #31406b;border-radius:14px;padding:14px 16px;">
                          <div style="font-size:11px;text-transform:uppercase;color:#8b9bc7;font-weight:700;">Your test duration</div>
                          <div style="margin-top:6px;font-size:16px;font-weight:700;color:#f8fafc;">%s (personal timer from join)</div>
                        </td></tr>
                        <tr><td style="background:linear-gradient(135deg,#1e1b4b,#172554);border:1px solid #4338ca;border-radius:14px;padding:14px 16px;">
                          <div style="font-size:11px;text-transform:uppercase;color:#a5b4fc;font-weight:700;">Join code</div>
                          <div style="margin-top:8px;font-size:26px;font-weight:800;letter-spacing:2px;font-family:Consolas,Monaco,monospace;color:#e0e7ff;">%s</div>
                        </td></tr>
                        <tr><td style="background:linear-gradient(135deg,#3b0764,#4c1d95);border:1px solid #a855f7;border-radius:14px;padding:14px 16px;">
                          <div style="font-size:11px;text-transform:uppercase;color:#e9d5ff;font-weight:700;">Your secret code (do not share)</div>
                          <div style="margin-top:8px;font-size:26px;font-weight:800;letter-spacing:2px;font-family:Consolas,Monaco,monospace;color:#faf5ff;">%s</div>
                        </td></tr>
                      </table>
                      <div style="background:#152038;border-left:4px solid #22d3ee;border-radius:10px;padding:14px 16px;margin:16px 0 24px;">
                        <div style="font-size:12px;font-weight:700;color:#67e8f9;text-transform:uppercase;">Instructions</div>
                        <p style="margin:8px 0 0;font-size:14px;line-height:1.55;color:#c7d2fe;">%s</p>
                      </div>
                      <table cellpadding="0" cellspacing="0" style="margin:0 auto;"><tr>
                        <td style="border-radius:12px;background:linear-gradient(135deg,#6366f1,#8b5cf6);">
                          <a href="%s" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:700;color:#fff;text-decoration:none;">Join Assessment →</a>
                        </td>
                      </tr></table>
                      <p style="margin:18px 0 0;font-size:12px;color:#7c8bb5;text-align:center;">
                        Support: %s<br/>
                        <a href="%s" style="color:#93c5fd;word-break:break-all;">%s</a>
                      </p>
                    </td></tr>
                  </table>
                  <p style="margin:18px 0 0;font-size:11px;color:#5b6a91;">Powered by CodeArena · In association with %s</p>
                </td></tr>
              </table>
            </body></html>
            """.formatted(
                escape(subject),
                escape(assessmentName),
                escape("Secure coding assessment"),
                escape(org),
                escape(window),
                escape(duration),
                escape(publicCode),
                escape(secretCode),
                escape(instr),
                joinUrl,
                escape(support),
                joinUrl,
                joinUrl,
                escape(org));

        String plain = """
            Invitation to %s

            Organization: %s
            Assessment window: %s
            Duration: %s
            Join code: %s
            Secret code: %s

            Instructions:
            %s

            Join link: %s
            Support: %s

            Powered by CodeArena
            """.formatted(
                assessmentName, org, window, duration, publicCode, secretCode, instr, joinUrl, support);

        sendHtml(toEmail, subject, html, plain);
    }

    private String formatWindow(LocalDateTime start, LocalDateTime end) {
        if (start == null && end == null) {
            return "See assessment page";
        }
        String s = start != null ? start.format(WHEN_FMT) : "?";
        String e = end != null ? end.format(WHEN_FMT) : "?";
        return s + "  →  " + e;
    }

    public void sendHtml(String to, String subject, String htmlBody, String plainFallback) {
        try {
            MimeMessage mime = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mime, true, "UTF-8");
            if (fromAddress != null && !fromAddress.isBlank()) {
                helper.setFrom(fromAddress);
            }
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(
                    plainFallback != null ? plainFallback : "Please view this email in an HTML-capable client.",
                    htmlBody);
            mailSender.send(mime);
        } catch (Exception e) {
            log.error("Failed to send HTML email to {}: {}", to, e.getMessage());
            throw new RuntimeException("Failed to send email to " + to + ": " + e.getMessage());
        }
    }

    private static String buildContestInviteHtml(
            String recipientName,
            String roomName,
            String roomCode,
            String secretCode,
            String hostName,
            String when,
            String duration,
            String note,
            String joinUrl,
            boolean isReminder) {
        String badge = isReminder ? "Contest reminder" : "Contest invitation";
        String name = escape(recipientName != null && !recipientName.isBlank() ? recipientName : "Coder");
        return """
            <!DOCTYPE html>
            <html lang="en">
            <head>
              <meta charset="UTF-8"/>
              <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
              <title>%s</title>
            </head>
            <body style="margin:0;padding:0;background:#0b1020;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#e8ecf8;">
              <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="background:linear-gradient(160deg,#0b1020 0%%,#121a33 50%%,#0b1020 100%%);padding:32px 12px;">
                <tr>
                  <td align="center">
                    <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#12182b;border-radius:20px;overflow:hidden;border:1px solid #2a3558;box-shadow:0 20px 50px rgba(0,0,0,0.45);">
                      <tr>
                        <td style="background:linear-gradient(135deg,#4f46e5 0%%,#7c3aed 45%%,#06b6d4 100%%);padding:28px 32px;">
                          <div style="font-size:12px;letter-spacing:1.6px;text-transform:uppercase;opacity:0.92;font-weight:700;">CodeArena</div>
                          <h1 style="margin:10px 0 0;font-size:26px;line-height:1.25;color:#ffffff;">%s</h1>
                          <p style="margin:10px 0 0;color:rgba(255,255,255,0.92);font-size:14px;">%s</p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:28px 32px 8px;">
                          <p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:#d7def5;">
                            Hi <strong style="color:#fff;">%s</strong>,
                          </p>
                          <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#b8c2e0;">
                            <strong style="color:#fff;">%s</strong> invited you to join
                            <strong style="color:#a5b4fc;">%s</strong>. Use the codes below to enter the room and compete.
                          </p>

                          <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="margin:0 0 20px;border-collapse:separate;border-spacing:0 10px;">
                            <tr>
                              <td style="background:#1a2340;border:1px solid #31406b;border-radius:14px;padding:16px 18px;">
                                <div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#8b9bc7;font-weight:700;">Scheduled start</div>
                                <div style="margin-top:6px;font-size:18px;font-weight:700;color:#f8fafc;">%s</div>
                              </td>
                            </tr>
                            <tr>
                              <td style="background:#1a2340;border:1px solid #31406b;border-radius:14px;padding:16px 18px;">
                                <div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#8b9bc7;font-weight:700;">Duration</div>
                                <div style="margin-top:6px;font-size:18px;font-weight:700;color:#f8fafc;">%s</div>
                              </td>
                            </tr>
                            <tr>
                              <td style="background:linear-gradient(135deg,#1e1b4b,#172554);border:1px solid #4338ca;border-radius:14px;padding:16px 18px;">
                                <div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#a5b4fc;font-weight:700;">Room code</div>
                                <div style="margin-top:8px;font-size:28px;font-weight:800;letter-spacing:3px;color:#e0e7ff;font-family:Consolas,Monaco,monospace;">%s</div>
                              </td>
                            </tr>
                            <tr>
                              <td style="background:linear-gradient(135deg,#3b0764,#4c1d95);border:1px solid #a855f7;border-radius:14px;padding:16px 18px;">
                                <div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#e9d5ff;font-weight:700;">Secret join code</div>
                                <div style="margin-top:8px;font-size:28px;font-weight:800;letter-spacing:3px;color:#faf5ff;font-family:Consolas,Monaco,monospace;">%s</div>
                                <div style="margin-top:8px;font-size:12px;color:#d8b4fe;">Keep this private — only invited participants should use it.</div>
                              </td>
                            </tr>
                          </table>

                          <div style="background:#152038;border-left:4px solid #22d3ee;border-radius:10px;padding:14px 16px;margin:0 0 24px;">
                            <div style="font-size:12px;font-weight:700;color:#67e8f9;letter-spacing:0.6px;text-transform:uppercase;">Host note</div>
                            <p style="margin:8px 0 0;font-size:14px;line-height:1.55;color:#c7d2fe;">%s</p>
                          </div>

                          <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 auto 8px;">
                            <tr>
                              <td align="center" style="border-radius:12px;background:linear-gradient(135deg,#6366f1,#8b5cf6);">
                                <a href="%s" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:12px;">
                                  Join contest lobby →
                                </a>
                              </td>
                            </tr>
                          </table>
                          <p style="margin:16px 0 0;font-size:12px;line-height:1.5;color:#7c8bb5;text-align:center;">
                            Or paste this link in your browser:<br/>
                            <a href="%s" style="color:#93c5fd;word-break:break-all;">%s</a>
                          </p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 32px 28px;">
                          <hr style="border:none;border-top:1px solid #243056;margin:12px 0 18px;"/>
                          <p style="margin:0;font-size:12px;line-height:1.55;color:#6b7aa3;text-align:center;">
                            The room starts automatically at the scheduled time.<br/>
                            Good luck — code clean, ship fast.
                          </p>
                        </td>
                      </tr>
                    </table>
                    <p style="margin:18px 0 0;font-size:11px;color:#5b6a91;">© CodeArena · Programming Skill Development Platform</p>
                  </td>
                </tr>
              </table>
            </body>
            </html>
            """.formatted(
                escape(badge),
                escape(roomName),
                escape(badge),
                name,
                escape(hostName != null ? hostName : "Your host"),
                escape(roomName),
                escape(when),
                escape(duration),
                escape(roomCode),
                escape(secretCode),
                escape(note),
                joinUrl,
                joinUrl,
                joinUrl);
    }

    private static String buildContestInvitePlain(
            String recipientName,
            String roomName,
            String roomCode,
            String secretCode,
            String hostName,
            String when,
            String duration,
            String note,
            String joinUrl) {
        return """
            Hi %s,

            %s invited you to the CodeArena contest: %s

            Scheduled start: %s
            Duration: %s
            Room code: %s
            Secret join code: %s

            Host note: %s

            Join here: %s

            The room starts automatically at the scheduled time.

            — CodeArena
            """.formatted(
                recipientName != null && !recipientName.isBlank() ? recipientName : "Coder",
                hostName != null ? hostName : "Your host",
                roomName,
                when,
                duration,
                roomCode,
                secretCode,
                note,
                joinUrl);
    }

    private static String escape(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }

    private static String safe(String s) {
        return s == null ? "Contest" : s.trim();
    }

    private static String trimSlash(String url) {
        if (url == null || url.isBlank()) return "http://localhost:5173";
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }

    private static String encodePath(String code) {
        if (code == null) return "";
        return code.trim().replace(" ", "%20");
    }
}
