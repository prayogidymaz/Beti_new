# Generated manually for Midtrans integration

from django.db import migrations, models
import django.utils.timezone


class Migration(migrations.Migration):

    dependencies = [
        ('payments', '0002_alter_payment_order'),
    ]

    operations = [
        # Add new Midtrans fields
        migrations.AddField(
            model_name='payment',
            name='transaction_id',
            field=models.CharField(blank=True, max_length=255, null=True, unique=True),
        ),
        migrations.AddField(
            model_name='payment',
            name='midtrans_order_id',
            field=models.CharField(blank=True, max_length=255, null=True, unique=True),
        ),
        migrations.AddField(
            model_name='payment',
            name='payment_type',
            field=models.CharField(blank=True, choices=[('credit_card', 'Credit Card'), ('bank_transfer', 'Bank Transfer'), ('echannel', 'E-Channel'), ('gopay', 'GoPay'), ('shopeepay', 'ShopeePay'), ('qris', 'QRIS'), ('cstore', 'Convenience Store'), ('akulaku', 'Akulaku'), ('bca_klikpay', 'BCA KlikPay'), ('bca_klikbca', 'BCA KlikBCA'), ('bri_epay', 'BRI E-Pay'), ('cimb_clicks', 'CIMB Clicks'), ('danamon_online', 'Danamon Online Banking'), ('indomaret', 'Indomaret'), ('alfamart', 'Alfamart')], max_length=50, null=True),
        ),
        migrations.AddField(
            model_name='payment',
            name='transaction_status',
            field=models.CharField(choices=[('pending', 'Pending'), ('settlement', 'Settlement'), ('capture', 'Capture'), ('deny', 'Deny'), ('cancel', 'Cancel'), ('expire', 'Expire'), ('failure', 'Failure'), ('refund', 'Refund'), ('partial_refund', 'Partial Refund'), ('authorize', 'Authorize')], default='pending', max_length=50),
        ),
        migrations.AddField(
            model_name='payment',
            name='transaction_time',
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='payment',
            name='settlement_time',
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='payment',
            name='gateway_response',
            field=models.JSONField(blank=True, default=dict),
        ),
        migrations.AddField(
            model_name='payment',
            name='redirect_url',
            field=models.URLField(blank=True, max_length=500, null=True),
        ),
        migrations.AddField(
            model_name='payment',
            name='created_at',
            field=models.DateTimeField(auto_now_add=True, default=django.utils.timezone.now),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name='payment',
            name='updated_at',
            field=models.DateTimeField(auto_now=True),
        ),
        # Remove old status field and rename to avoid conflicts
        migrations.RemoveField(
            model_name='payment',
            name='status',
        ),
        # Add indexes
        migrations.AddIndex(
            model_name='payment',
            index=models.Index(fields=['transaction_id'], name='payments_pa_transac_idx'),
        ),
        migrations.AddIndex(
            model_name='payment',
            index=models.Index(fields=['midtrans_order_id'], name='payments_pa_midtran_idx'),
        ),
        migrations.AddIndex(
            model_name='payment',
            index=models.Index(fields=['transaction_status'], name='payments_pa_transac_status_idx'),
        ),
        # Update amount field precision
        migrations.AlterField(
            model_name='payment',
            name='amount',
            field=models.DecimalField(decimal_places=2, max_digits=12),
        ),
    ]