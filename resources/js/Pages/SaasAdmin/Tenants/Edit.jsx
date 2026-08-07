import { Head, Link, useForm } from '@inertiajs/react';
import SaasAdminLayout from '@/Layouts/SaasAdminLayout';
import { Card, CardContent, Button, Input, Label, Select } from '@/Components/UI';
import { ArrowLeft } from 'lucide-react';

export default function Edit({ tenant, subscription, plans }) {
    const { data, setData, put, processing, errors } = useForm({
        name: tenant.name || '',
        email: tenant.email || '',
        is_active: tenant.is_active ? '1' : '0',
        plan_id: subscription?.plan_id ? String(subscription.plan_id) : '',
        subscription_status: subscription?.status || '',
        expires_at: subscription?.expires_at ? subscription.expires_at.slice(0, 10) : '',
    });

    const submit = (e) => {
        e.preventDefault();
        put(route('admin.tenants.update', tenant.id));
    };

    return (
        <SaasAdminLayout>
            <Head title={`Edit ${tenant.name}`} />

            <div className="flex items-center mb-8 gap-4">
                <Link href={route('admin.tenants.index')} className="text-gray-500 hover:text-gray-900">
                    <ArrowLeft className="w-5 h-5" />
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Edit Tenant</h1>
                    <p className="text-gray-500">{tenant.id}.buildypos.store</p>
                </div>
            </div>

            <Card className="max-w-2xl">
                <CardContent className="pt-6">
                    <form onSubmit={submit} className="space-y-4">
                        <div>
                            <Label htmlFor="name" value="Store Name" />
                            <Input
                                id="name"
                                type="text"
                                value={data.name}
                                className="mt-1 block w-full"
                                onChange={(e) => setData('name', e.target.value)}
                            />
                            {errors.name && <div className="text-red-500 text-sm mt-1">{errors.name}</div>}
                        </div>

                        <div>
                            <Label htmlFor="email" value="Owner Email" />
                            <Input
                                id="email"
                                type="email"
                                value={data.email}
                                className="mt-1 block w-full"
                                onChange={(e) => setData('email', e.target.value)}
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                Also updates the owner's login email inside the tenant's own database.
                            </p>
                            {errors.email && <div className="text-red-500 text-sm mt-1">{errors.email}</div>}
                        </div>

                        <div>
                            <Label htmlFor="is_active" value="Status" />
                            <Select
                                id="is_active"
                                value={data.is_active}
                                className="mt-1 block w-full"
                                onChange={(e) => setData('is_active', e.target.value)}
                            >
                                <option value="1">Active</option>
                                <option value="0">Inactive</option>
                            </Select>
                            {errors.is_active && <div className="text-red-500 text-sm mt-1">{errors.is_active}</div>}
                        </div>

                        <hr className="my-2" />
                        <p className="text-sm font-semibold text-gray-700">Subscription</p>

                        <div>
                            <Label htmlFor="plan_id" value="Plan" />
                            <Select
                                id="plan_id"
                                value={data.plan_id}
                                className="mt-1 block w-full"
                                onChange={(e) => setData('plan_id', e.target.value)}
                            >
                                <option value="">— No change —</option>
                                {plans.map((plan) => (
                                    <option key={plan.id} value={plan.id}>{plan.name}</option>
                                ))}
                            </Select>
                            {errors.plan_id && <div className="text-red-500 text-sm mt-1">{errors.plan_id}</div>}
                        </div>

                        <div>
                            <Label htmlFor="subscription_status" value="Subscription Status" />
                            <Select
                                id="subscription_status"
                                value={data.subscription_status}
                                className="mt-1 block w-full"
                                onChange={(e) => setData('subscription_status', e.target.value)}
                            >
                                <option value="">— No change —</option>
                                <option value="active">Active</option>
                                <option value="pending">Pending</option>
                                <option value="expired">Expired</option>
                                <option value="cancelled">Cancelled</option>
                            </Select>
                            {errors.subscription_status && <div className="text-red-500 text-sm mt-1">{errors.subscription_status}</div>}
                        </div>

                        <div>
                            <Label htmlFor="expires_at" value="Expires At" />
                            <Input
                                id="expires_at"
                                type="date"
                                value={data.expires_at}
                                className="mt-1 block w-full"
                                onChange={(e) => setData('expires_at', e.target.value)}
                            />
                            {errors.expires_at && <div className="text-red-500 text-sm mt-1">{errors.expires_at}</div>}
                            {!subscription && (
                                <p className="text-xs text-gray-500 mt-1">
                                    This tenant has no subscription yet — pick a plan above to create one.
                                </p>
                            )}
                        </div>

                        <div className="flex justify-end pt-4">
                            <Button type="submit" disabled={processing}>
                                Save Changes
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </SaasAdminLayout>
    );
}
