import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { MailService } from './mail.service';

jest.mock('nodemailer', () => ({ createTransport: jest.fn() }));

describe('MailService', () => {
  const sendMail = jest.fn();
  const config = { get: jest.fn() };
  let service: MailService;

  beforeEach(() => {
    jest.clearAllMocks();
    (nodemailer.createTransport as jest.Mock).mockReturnValue({ sendMail });
    service = new MailService(config as unknown as ConfigService);
  });

  it('usa host y puerto por defecto para enviar el código', async () => {
    config.get.mockReturnValue(undefined);
    await service.enviarCodigo('ana@example.test', '123456');
    expect(nodemailer.createTransport).toHaveBeenCalledWith({ host: '127.0.0.1', port: 1025, secure: false });
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
      to: 'ana@example.test', subject: expect.stringContaining('verificación'),
      text: expect.stringContaining('123456'),
    }));
  });

  it('usa la configuración SMTP indicada en el entorno', async () => {
    config.get.mockImplementation((key: string) => ({ SMTP_HOST: 'mailpit', SMTP_PORT: '2525' })[key]);
    await service.enviarCodigo('ana@example.test', '654321');
    expect(nodemailer.createTransport).toHaveBeenCalledWith({ host: 'mailpit', port: 2525, secure: false });
  });
});
