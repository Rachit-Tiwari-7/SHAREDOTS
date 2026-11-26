import 'package:flutter/material.dart';
import 'package:flutter_hbb/mobile/widgets/mpin_lock_gate.dart';
import 'package:flutter_test/flutter_test.dart';

class FakeMpinBackend implements MpinBackend {
  String? _pin;
  bool _biometricEnabled = false;
  bool biometricAvailable;
  bool biometricAuthResult;
  int authenticateCalls = 0;

  FakeMpinBackend({
    String? initialPin,
    bool initialBiometricEnabled = false,
    this.biometricAvailable = true,
    this.biometricAuthResult = true,
  })  : _pin = initialPin,
        _biometricEnabled = initialBiometricEnabled;

  @override
  Future<bool> hasPin() async => _pin != null;

  @override
  Future<bool> setPin(String pin) async {
    if (pin.length < 4 || !RegExp(r'^\d+$').hasMatch(pin)) return false;
    _pin = pin;
    return true;
  }

  @override
  Future<bool> verifyPin(String pin) async => _pin != null && _pin == pin;

  @override
  Future<void> clearPin() async {
    _pin = null;
    _biometricEnabled = false;
  }

  @override
  Future<bool> isBiometricEnabled() async => _pin != null && _biometricEnabled;

  @override
  Future<void> setBiometricEnabled(bool enabled) async {
    _biometricEnabled = enabled && _pin != null;
  }

  @override
  Future<bool> canAuthenticateBiometric() async => biometricAvailable;

  @override
  Future<bool> authenticateBiometric() async {
    authenticateCalls += 1;
    return biometricAuthResult;
  }
}

Widget _wrapGate(FakeMpinBackend backend) {
  return MaterialApp(
    home: MpinLockGate(
      backend: backend,
      enabled: true,
      child: const Scaffold(body: Text('UNLOCKED_HOME')),
    ),
  );
}

void main() {
  testWidgets(
      'first launch prompts MPIN setup, validates match, then prompts biometric opt-in and unlocks on opt-in',
      (tester) async {
    final backend = FakeMpinBackend(
      biometricAvailable: true,
      biometricAuthResult: true,
    );

    await tester.pumpWidget(_wrapGate(backend));
    await tester.pumpAndSettle();

    expect(find.text('Set Up MPIN'), findsOneWidget);
    expect(find.text('UNLOCKED_HOME'), findsNothing);

    // Mismatched MPIN shows validation error.
    await tester.enterText(find.byKey(const Key('mpin_setup_pin_field')), '1234');
    await tester.enterText(
        find.byKey(const Key('mpin_setup_confirm_field')), '9999');
    await tester.tap(find.text('Save MPIN'));
    await tester.pumpAndSettle();
    expect(find.text('MPINs do not match'), findsOneWidget);

    // Matching MPIN saves and transitions to biometric opt-in prompt.
    await tester.enterText(
        find.byKey(const Key('mpin_setup_confirm_field')), '1234');
    await tester.tap(find.text('Save MPIN'));
    await tester.pumpAndSettle();

    expect(await backend.hasPin(), isTrue);
    expect(find.text('Enable Biometric Unlock?'), findsOneWidget);
    expect(find.text('Enable Biometrics'), findsOneWidget);
    expect(find.text('Skip for now'), findsOneWidget);

    // Opting in authenticates and enables biometrics, then unlocks.
    await tester.tap(find.text('Enable Biometrics'));
    await tester.pumpAndSettle();

    expect(backend.authenticateCalls, 1);
    expect(await backend.isBiometricEnabled(), isTrue);
    expect(find.text('UNLOCKED_HOME'), findsOneWidget);
  });

  testWidgets('first launch allows skipping biometric opt-in', (tester) async {
    final backend = FakeMpinBackend(biometricAvailable: true);

    await tester.pumpWidget(_wrapGate(backend));
    await tester.pumpAndSettle();

    await tester.enterText(find.byKey(const Key('mpin_setup_pin_field')), '2580');
    await tester.enterText(
        find.byKey(const Key('mpin_setup_confirm_field')), '2580');
    await tester.tap(find.text('Save MPIN'));
    await tester.pumpAndSettle();

    expect(find.text('Enable Biometric Unlock?'), findsOneWidget);
    await tester.tap(find.text('Skip for now'));
    await tester.pumpAndSettle();

    expect(backend.authenticateCalls, 0);
    expect(await backend.isBiometricEnabled(), isFalse);
    expect(find.text('UNLOCKED_HOME'), findsOneWidget);
  });

  testWidgets('first launch unlocks directly when biometrics are unavailable',
      (tester) async {
    final backend = FakeMpinBackend(biometricAvailable: false);

    await tester.pumpWidget(_wrapGate(backend));
    await tester.pumpAndSettle();

    await tester.enterText(find.byKey(const Key('mpin_setup_pin_field')), '4321');
    await tester.enterText(
        find.byKey(const Key('mpin_setup_confirm_field')), '4321');
    await tester.tap(find.text('Save MPIN'));
    await tester.pumpAndSettle();

    expect(find.text('UNLOCKED_HOME'), findsOneWidget);
  });

  testWidgets('subsequent launch requires MPIN and rejects wrong PIN',
      (tester) async {
    final backend = FakeMpinBackend(
      initialPin: '5678',
      biometricAvailable: true,
      initialBiometricEnabled: false,
    );

    await tester.pumpWidget(_wrapGate(backend));
    await tester.pumpAndSettle();

    expect(find.text('Enter MPIN'), findsOneWidget);
    await tester.enterText(
        find.byKey(const Key('mpin_unlock_pin_field')), '0000');
    await tester.tap(find.text('Unlock'));
    await tester.pumpAndSettle();
    expect(find.text('Incorrect MPIN'), findsOneWidget);
    expect(find.text('UNLOCKED_HOME'), findsNothing);

    await tester.enterText(
        find.byKey(const Key('mpin_unlock_pin_field')), '5678');
    await tester.tap(find.text('Unlock'));
    await tester.pumpAndSettle();
    expect(find.text('UNLOCKED_HOME'), findsOneWidget);
  });
}
