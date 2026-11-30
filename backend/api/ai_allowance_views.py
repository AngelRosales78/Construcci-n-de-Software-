from django.db import transaction
from django.utils import timezone
from rest_framework import serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from .ai_allowance import allowance, limits, ZONE
from .models import AIPlanPolicy, AIInteraction, AdministrationEvent, User
from .monitoring_views import MonitoringView
from .market_views import ExactSerializer
from .personal_views import Conflict
from .user_management import is_administrator


class MyAIAllowanceView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        return Response(allowance(request.user), headers={'Cache-Control':'private, no-store'})


class AIPlanPolicyView(MonitoringView):
    def get(self, request):
        policy = limits()
        today = timezone.now().astimezone(ZONE).date()
        return Response(policy | {'completed_today':AIInteraction.objects.filter(date=today, state='completed').count(),
            'accounts_today':AIInteraction.objects.filter(date=today,state='completed').values('user').distinct().count(),
            'rule':'Una respuesta generada y validada cuenta como una consulta, aunque use varias llamadas al modelo. Las respuestas guardadas, saludos, aclaraciones sin IA y fallos no descuentan consultas.'})

    def patch(self, request):
        class Input(ExactSerializer):
            version = serializers.IntegerField(min_value=0)
            free = serializers.IntegerField(min_value=1, max_value=1000)
            pro = serializers.IntegerField(min_value=1, max_value=10000)

            def validate(self, values):
                if values['pro'] <= values['free']:
                    raise serializers.ValidationError('Pro debe ofrecer más consultas que Free.')
                return values
        form = Input(data=request.data)
        form.is_valid(raise_exception=True)
        limits()
        with transaction.atomic():
            actor = User.objects.select_for_update().get(pk=request.user.pk)
            if not is_administrator(actor):
                from rest_framework.exceptions import PermissionDenied
                raise PermissionDenied('Se requiere un administrador activo.')
            row = AIPlanPolicy.objects.select_for_update().get(pk=1)
            if row.version != form.validated_data['version']:
                raise Conflict('Los límites cambiaron. Actualiza la pantalla antes de guardar.')
            before = {'free':row.free_daily, 'pro':row.pro_daily}
            row.free_daily, row.pro_daily = form.validated_data['free'], form.validated_data['pro']
            row.version += 1
            row.save()
            AdministrationEvent.objects.create(actor=actor,action='ai_plan_limits',changes={'before':before,'after':{'free':row.free_daily,'pro':row.pro_daily}})
        return Response(limits())
