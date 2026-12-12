/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable prettier/prettier */
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Session } from './schema/session.schema';
import { Model } from 'mongoose';
import { SessionDto } from './dto/session.dto';
import { randomBytes, createHash } from 'crypto';
import { Types } from 'mongoose';
import { SessionDevice } from './schema/session-device.schema';

@Injectable()
export class SessionService {
  constructor(
    @InjectModel(Session.name)
    private sessionModel: Model<Session>,

    @InjectModel(SessionDevice.name)
    private sessionDeviceModel: Model<SessionDevice>,
  ) {}

  async getSession() {
    return await this.sessionModel.find().exec();
  }

  async createSession(sessionData: SessionDto) {
    const restaurantId = new Types.ObjectId(sessionData.restaurantId);
    const token = randomBytes(32).toString('hex');
    const hashedToken = createHash('sha256').update(token).digest('hex');
    const status = 'active';

    const mongoSession = await this.sessionModel.db.startSession();
    let response;
    try {
      await mongoSession.withTransaction(async () => {
        // 1. Create Session

        const session = await this.sessionModel.create({
          restaurantId,
          table: sessionData.table,
          status,
        });
        // 2. Create SessionDevice using the new Session ID
        const sessionDevice = await this.sessionDeviceModel.create({
          sessionId: session._id,
          hashedToken,
        });
        console.log('Session created:', session);
        console.log('SessionDevice created:', sessionDevice);
        response = { session, token };
      });
    } finally {
      await mongoSession.endSession();
    }

    return response;
  }

  async isValid(token: string) {
    const hashedToken = createHash('sha256').update(token).digest('hex');

    const device = await this.sessionDeviceModel.findOne({ hashedToken });

    if (!device) {
      throw new UnauthorizedException('Invalid dining session');
    }

    if (device.revokedAt) {
      throw new UnauthorizedException('Device access has been revoked');
    }

    const session = await this.sessionModel.findById({
      _id: device?.sessionId,
    });

    if (!session) {
      throw new UnauthorizedException('Invalid dining session');
    }

    if (session.status !== 'active') {
      throw new UnauthorizedException('Dining session is not active');
    }

    if (session.expiresAt && session.expiresAt <= new Date()) {
      throw new UnauthorizedException('Dining session expired');
    }

    return session;
  }

  async findActiveSession(restaurantId: string, table: number) {
    const session = await this.sessionModel.findOne({
      restaurantId: new Types.ObjectId(restaurantId),
      table,
      status: 'active',
      $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
    });

    return session;
  }

  async joinSession(sessionId: string) {
    // Find the existing dining session
    const session = await this.sessionModel.findById(sessionId);

    if (!session) {
      throw new NotFoundException('Dining session not found');
    }

    // Ensure the session is still active
    if (session.status !== 'active') {
      throw new ConflictException('This dining session is no longer active');
    }

    if (session.expiresAt && session.expiresAt <= new Date()) {
      throw new ConflictException('This dining session has expired');
    }

    // Generate a new device token
    const token = randomBytes(32).toString('hex');

    // Hash the token before storing it
    const hashedToken = createHash('sha256').update(token).digest('hex');

    // Create a new device linked to the existing session
    await this.sessionDeviceModel.create({
      sessionId: session._id,
      hashedToken,
    });

    // Return the session and raw token to the controller.
    // The controller will put the token in an HTTP-only cookie.
    return {
      session,
      token,
    };
  }

  async closeSession(sessionId: string) {
    if (!Types.ObjectId.isValid(sessionId)) {
      throw new BadRequestException('Invalid dining session ID');
    }

    const mongoSession = await this.sessionModel.db.startSession();

    try {
      let alreadyClosed = false;

      await mongoSession.withTransaction(async () => {
        const session = await this.sessionModel
          .findById(sessionId)
          .session(mongoSession);

        if (!session) {
          throw new NotFoundException('Dining session not found');
        }

        if (session.status === 'closed') {
          alreadyClosed = true;
          return;
        }

        await this.sessionModel.updateOne(
          { _id: session._id, status: 'active' },
          { $set: { status: 'closed' } },
          { session: mongoSession },
        );

        await this.sessionDeviceModel.updateMany(
          {
            sessionId: session._id,
            revokedAt: null,
          },
          {
            $set: { revokedAt: new Date() },
          },
          { session: mongoSession },
        );
      });

      return {
        message: alreadyClosed
          ? 'Dining session is already closed'
          : 'Dining session closed successfully',
      };
    } finally {
      await mongoSession.endSession();
    }
  }

  async getAllSessionsByRestaurantId(restaurantId: string) {
    if (!Types.ObjectId.isValid(restaurantId)) {
      throw new BadRequestException('Invalid restaurant ID');
    }

    return this.sessionModel.aggregate([
      {
        $match: {
          restaurantId: new Types.ObjectId(restaurantId),
          status: 'active',
          $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
        },
      },
      {
        $lookup: {
          from: 'orders',
          localField: '_id',
          foreignField: 'sessionId',
          as: 'orders',
        },
      },
      {
        $lookup: {
          from: 'sessiondevices',
          let: { currentSessionId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$sessionId', '$$currentSessionId'] },
                    { $eq: ['$revokedAt', null] },
                  ],
                },
              },
            },
          ],
          as: 'devices',
        },
      },
      {
        $addFields: {
          totalOrders: { $size: '$orders' },
          connectedDevices: { $size: '$devices' },
        },
      },
      {
        $project: {
          _id: 1,
          table: 1,
          status: 1,
          totalOrders: 1,
          connectedDevices: 1,
        },
      },
      {
        $sort: { createdAt: -1 },
      },
    ]);
  }
}
