import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user?.isAdmin) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const { files } = await request.json();

    // Update each document's order in a transaction
    await prisma.$transaction(
      files.map(({ id, order }: { id: string; order: number }) =>
        prisma.documentation.update({
          where: { id },
          data: { order },
        })
      )
    );

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Error reordering documents:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
} 