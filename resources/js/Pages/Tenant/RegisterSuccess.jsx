import { Head } from '@inertiajs/react';
import { Card, CardContent, Button } from '@/Components/UI';
import { CheckCircle } from 'lucide-react';

export default function RegisterSuccess({ url, kasirEmail, kasirPassword }) {
    return (
        <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <Head title="Store Created Successfully" />

            <div className="sm:mx-auto sm:w-full sm:max-w-md">
                <Card>
                    <CardContent className="py-12 px-4 sm:px-10 text-center">
                        <CheckCircle className="mx-auto h-16 w-16 text-green-500 mb-6" />
                        <h2 className="text-2xl font-extrabold text-gray-900 mb-2">
                            Store Created Successfully!
                        </h2>
                        <p className="text-gray-600 mb-8">
                            Your store has been created and your database is ready. You can now log in to your store dashboard.
                        </p>

                        {kasirPassword && (
                            <div className="mb-8 text-left bg-amber-50 border border-amber-200 rounded-lg p-4">
                                <p className="text-sm font-semibold text-amber-800 mb-2">
                                    Default Cashier Account
                                </p>
                                <p className="text-xs text-amber-700 mb-3">
                                    Save these credentials now — the password is shown only once and cannot be recovered later.
                                </p>
                                <div className="text-sm font-mono bg-white rounded border border-amber-200 px-3 py-2 space-y-1">
                                    <div><span className="text-gray-500">Email:</span> {kasirEmail}</div>
                                    <div><span className="text-gray-500">Password:</span> {kasirPassword}</div>
                                </div>
                            </div>
                        )}

                        <a href={url} className="block">
                            <Button className="w-full justify-center text-lg h-12">
                                Go to My Store
                            </Button>
                        </a>
                        
                        <p className="mt-4 text-sm text-gray-500">
                            URL: <a href={url} className="text-primary-600 hover:underline">{url}</a>
                        </p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
