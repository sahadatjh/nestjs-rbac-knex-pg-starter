import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import * as handlebars from 'handlebars';
import * as fs from 'fs';
import * as path from 'path';

export interface SendMailOptions {
  to: string;
  subject: string;
  html?: string;
  text?: string;
  template?: string; // name of the template file without .hbs
  context?: Record<string, any>; // dynamic variables for template
}

@Injectable()
export class MailService {
  private transporter: nodemailer.Transporter;
  private readonly logger = new Logger(MailService.name);

  constructor(private configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('mail.host'),
      port: this.configService.get<number>('mail.port'),
      secure: this.configService.get<boolean>('mail.secure'),
      auth: {
        user: this.configService.get<string>('mail.auth.user'),
        pass: this.configService.get<string>('mail.auth.pass'),
      },
    });
  }

  async sendMail(options: SendMailOptions): Promise<void> {
    try {
      let htmlContent = options.html;

      // If a template is provided, compile it using Handlebars
      if (options.template) {
        const templatePath = path.join(
          process.cwd(),
          'src',
          'shared',
          'templates',
          'email',
          `${options.template}.hbs`,
        );

        if (fs.existsSync(templatePath)) {
          const templateSource = fs.readFileSync(templatePath, 'utf-8');
          const compiledTemplate = handlebars.compile(templateSource);
          htmlContent = compiledTemplate(options.context || {});
        } else {
          this.logger.warn(`Email template not found at ${templatePath}`);
        }
      }

      const mailOptions = {
        from: {
          name: this.configService.get<string>('mail.from.name', 'NestJS Starter'),
          address: this.configService.get<string>('mail.from.address', 'no-reply@example.com'),
        },
        to: options.to,
        subject: options.subject,
        html: htmlContent,
        text: options.text,
      };

      await this.transporter.sendMail(mailOptions);
      this.logger.log(`Email successfully sent to ${options.to}`);
    } catch (error) {
      this.logger.error(`Failed to send email to ${options.to}`, error.stack);
      // Graceful fallback: We log the error but don't necessarily crash the app
    }
  }
}
