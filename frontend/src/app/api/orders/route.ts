import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { Order, Model3D } from '@/lib/models';
import { getCurrentUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    await dbConnect();
    const { modelIds } = await request.json();

    // Get models
    const models = await Model3D.find({ _id: { $in: modelIds } });
    
    if (models.length !== modelIds.length) {
      return NextResponse.json(
        { error: 'Some models not found' },
        { status: 404 }
      );
    }

    // Calculate total
    const total = models.reduce((sum, model) => sum + model.price, 0);

    // Create order (dev mode: bypass payment)
    const order = await Order.create({
      userId: currentUser.userId,
      modelIds,
      totalAmount: total,
      status: 'completed',
    });

    return NextResponse.json(order);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    await dbConnect();
    
    // Get user's orders
    const orders = await Order.find({ userId: currentUser.userId });
    
    // Get all purchased model IDs
    const modelIds = orders.flatMap(order => order.modelIds);
    const uniqueIds = [...new Set(modelIds.map(id => id.toString()))];
    
    // Get models
    const models = await Model3D.find({ _id: { $in: uniqueIds } });
    
    return NextResponse.json(models);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}