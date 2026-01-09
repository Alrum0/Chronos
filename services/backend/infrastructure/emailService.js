import nodemailer from "nodemailer";

export default class EmailService {
  constructor() {
    this.transporter = this._createTransporter();
    this.origin = process.env.ORIGIN;
  }

  /**
   * Format a date for email display with timezone support
   * @param {Date} date - The date to format
   * @param {string} timezone - IANA timezone string (e.g., "America/New_York", "Europe/London")
   * @returns {string} - Formatted date string
   */
  formatDateForEmail(date, timezone = "UTC") {
    try {
      const dateObj = new Date(date);
      return dateObj.toLocaleString("en-US", {
        timeZone: timezone,
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZoneName: "short",
      });
    } catch (error) {
      return new Date(date).toLocaleString("en-US", {
        timeZone: "UTC",
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZoneName: "short",
      });
    }
  }

  async sendConfirmationEmail(to, userId, token) {
    const confirmLink = `${this.origin}/confirm?token=${encodeURIComponent(
      token
    )}&userId=${encodeURIComponent(userId)}`;
    const subject = "Please confirm your account";
    const html = `
            <h1>Confirm your account</h1>
            <p>Click the link below to confirm your account:</p>
            <a href="${confirmLink}">Confirm Account</a>
        `;
    await this.sendEmail(to, subject, html);
  }

  async sendResetPasswordEmail(to, token) {
    const resetLink = `${this.origin}/reset-password?token=${encodeURIComponent(
      token
    )}`;
    const subject = "Reset your password";
    const html = `
            <h1>Reset your password</h1>
            <p>Click the link below to reset your password:</p>
            <a href="${resetLink}">Reset Password</a>
        `;
    await this.sendEmail(to, subject, html);
  }

  async sendEventCreatedEmail(to, event, timezone = "UTC") {
    const subject = `New Event Created: ${event.title}`;
    const html = `
            <h1>New Event Created</h1>
            <p>An event titled "<strong>${
              event.title
            }</strong>" has been created.</p>
            <p>Event Details:</p>
            <ul>
                <li><strong>Date:</strong> ${this.formatDateForEmail(
                  event.startDate,
                  timezone
                )}</li>
                <li><strong>Description:</strong> ${
                  event.description || "N/A"
                }</li>
            </ul>
        `;
    await this.sendEmail(to, subject, html);
  }

  async sendEventUpdatedEmail(to, event, updatedData) {
    const subject = `Event Updated: ${event.title}`;
    let updatedFieldsHtml = "";
    for (const [key, value] of Object.entries(updatedData)) {
      updatedFieldsHtml += `<li><strong>${key}:</strong> ${value}</li>`;
    }
    const html = `
            <h1>Event Updated</h1>
            <p>The event titled "<strong>${event.title}</strong>" has been updated.</p>
            <p>Updated Details:</p>
            <ul>
                ${updatedFieldsHtml}
            </ul>
        `;
    await this.sendEmail(to, subject, html);
  }

  async sendEmailAddedToEvent(to, event, timezone = "UTC") {
    const subject = `You've been added to an event: ${event.title}`;
    const html = `
            <h1>You've been added to an event</h1>
            <p>You have been added to the event titled "<strong>${
              event.title
            }</strong>".</p>
            <p>Event Details:</p>
            <ul>
                <li><strong>Date:</strong> ${this.formatDateForEmail(
                  event.startDate,
                  timezone
                )}</li>
                <li><strong>Description:</strong> ${
                  event.description || "N/A"
                }</li>
            </ul>
        `;
    await this.sendEmail(to, subject, html);
  }

  async sendEventInvitationEmail(to, event, inviteLink, timezone = "UTC") {
    const subject = `You're invited: ${event.title}`;
    const html = `
            <h1>You're invited to an event</h1>
            <p>You have been invited to the event titled "<strong>${
              event.title
            }</strong>".</p>
            <p>Event Details:</p>
            <ul>
                <li><strong>Date:</strong> ${this.formatDateForEmail(
                  event.startDate,
                  timezone
                )}</li>
                <li><strong>Description:</strong> ${
                  event.description || "N/A"
                }</li>
            </ul>
            <p><a href="${inviteLink}">Click here to accept the invitation</a></p>
        `;
    await this.sendEmail(to, subject, html);
  }

  async sendEmail(to, subject, html) {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to,
      subject,
      html,
    };
    await this.transporter.sendMail(mailOptions);
  }

  _createTransporter() {
    return nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }
}
