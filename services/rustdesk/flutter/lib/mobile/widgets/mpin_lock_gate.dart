import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../common.dart';

abstract class MpinBackend {
  Future<bool> hasPin();
  Future<bool> setPin(String pin);
  Future<bool> verifyPin(String pin);
  Future<void> clearPin();
  Future<bool> isBiometricEnabled();
  Future<void> setBiometricEnabled(bool enabled);
  Future<bool> canAuthenticateBiometric();
  Future<bool> authenticateBiometric();
}

class MethodChannelMpinBackend implements MpinBackend {
  const MethodChannelMpinBackend();

  @override
  Future<bool> hasPin() => MpinService.hasPin();

  @override
  Future<bool> setPin(String pin) => MpinService.setPin(pin);

  @override
  Future<bool> verifyPin(String pin) => MpinService.verifyPin(pin);

  @override
  Future<void> clearPin() => MpinService.clearPin();

  @override
  Future<bool> isBiometricEnabled() => MpinService.isBiometricEnabled();

  @override
  Future<void> setBiometricEnabled(bool enabled) =>
      MpinService.setBiometricEnabled(enabled);

  @override
  Future<bool> canAuthenticateBiometric() =>
      MpinService.canAuthenticateBiometric();

  @override
  Future<bool> authenticateBiometric() => MpinService.authenticateBiometric();
}

class MpinService {
  static const MethodChannel _channel = MethodChannel('mChannel');

  static Future<bool> hasPin() async {
    if (!isAndroid) return false;
    try {
      return await _channel.invokeMethod<bool>('mpin_has_pin') ?? false;
    } catch (_) {
      return false;
    }
  }

  static Future<bool> setPin(String pin) async {
    if (!isAndroid) return false;
    try {
      return await _channel.invokeMethod<bool>('mpin_set_pin', {'pin': pin}) ??
          false;
    } catch (_) {
      return false;
    }
  }

  static Future<bool> verifyPin(String pin) async {
    if (!isAndroid) return false;
    try {
      return await _channel
              .invokeMethod<bool>('mpin_verify_pin', {'pin': pin}) ??
          false;
    } catch (_) {
      return false;
    }
  }

  static Future<void> clearPin() async {
    if (!isAndroid) return;
    try {
      await _channel.invokeMethod('mpin_clear_pin');
    } catch (_) {}
  }

  static Future<bool> isBiometricEnabled() async {
    if (!isAndroid) return false;
    try {
      return await _channel.invokeMethod<bool>('mpin_is_biometric_enabled') ??
          false;
    } catch (_) {
      return false;
    }
  }

  static Future<void> setBiometricEnabled(bool enabled) async {
    if (!isAndroid) return;
    try {
      await _channel
          .invokeMethod('mpin_set_biometric_enabled', {'enabled': enabled});
    } catch (_) {}
  }

  static Future<bool> canAuthenticateBiometric() async {
    if (!isAndroid) return false;
    try {
      return await _channel
              .invokeMethod<bool>('mpin_can_authenticate_biometric') ??
          false;
    } catch (_) {
      return false;
    }
  }

  static Future<bool> authenticateBiometric() async {
    if (!isAndroid) return false;
    try {
      return await _channel
              .invokeMethod<bool>('mpin_authenticate_biometric') ??
          false;
    } catch (_) {
      return false;
    }
  }
}

enum _MpinGateStage {
  loading,
  setupPin,
  setupBiometric,
  unlock,
  unlocked,
}

class MpinLockGate extends StatefulWidget {
  final Widget child;
  final MpinBackend backend;
  final bool? enabled;

  const MpinLockGate({
    Key? key,
    required this.child,
    this.backend = const MethodChannelMpinBackend(),
    this.enabled,
  }) : super(key: key);

  @override
  State<MpinLockGate> createState() => _MpinLockGateState();
}

class _MpinLockGateState extends State<MpinLockGate> {
  _MpinGateStage _stage = _MpinGateStage.loading;
  bool _biometricEnabled = false;
  bool _biometricAvailable = false;
  bool _obscure = true;
  bool _busy = false;
  String? _error;
  final TextEditingController _pinController = TextEditingController();
  final TextEditingController _confirmPinController = TextEditingController();

  bool get _isEnabled => widget.enabled ?? isAndroid;

  @override
  void initState() {
    super.initState();
    _checkLockState();
  }

  @override
  void dispose() {
    _pinController.dispose();
    _confirmPinController.dispose();
    super.dispose();
  }

  Future<void> _checkLockState() async {
    if (!_isEnabled) {
      if (mounted) {
        setState(() {
          _stage = _MpinGateStage.unlocked;
        });
      }
      return;
    }
    final hasPin = await widget.backend.hasPin();
    final bioEnabled = await widget.backend.isBiometricEnabled();
    final bioAvail = await widget.backend.canAuthenticateBiometric();
    if (!mounted) return;
    setState(() {
      _biometricEnabled = bioEnabled;
      _biometricAvailable = bioAvail;
      _stage = hasPin ? _MpinGateStage.unlock : _MpinGateStage.setupPin;
    });
    if (hasPin && bioEnabled && bioAvail) {
      _tryBiometric();
    }
  }

  Future<void> _tryBiometric() async {
    final ok = await widget.backend.authenticateBiometric();
    if (ok && mounted) {
      setState(() {
        _stage = _MpinGateStage.unlocked;
        _error = null;
      });
    }
  }

  Future<void> _submitSetupPin() async {
    if (_busy) return;
    final pin = _pinController.text.trim();
    final confirm = _confirmPinController.text.trim();
    if (pin.length < 4) {
      setState(() => _error = 'Enter at least 4 digits');
      return;
    }
    if (pin != confirm) {
      setState(() => _error = 'MPINs do not match');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    final ok = await widget.backend.setPin(pin);
    if (!mounted) return;
    if (!ok) {
      setState(() {
        _busy = false;
        _error = 'Unable to save MPIN';
      });
      return;
    }
    _pinController.clear();
    _confirmPinController.clear();
    setState(() {
      _busy = false;
      _error = null;
      _stage = _biometricAvailable
          ? _MpinGateStage.setupBiometric
          : _MpinGateStage.unlocked;
    });
  }

  Future<void> _optInBiometric() async {
    if (_busy) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    final ok = await widget.backend.authenticateBiometric();
    if (!mounted) return;
    if (ok) {
      await widget.backend.setBiometricEnabled(true);
      if (!mounted) return;
      setState(() {
        _busy = false;
        _biometricEnabled = true;
        _stage = _MpinGateStage.unlocked;
      });
    } else {
      setState(() {
        _busy = false;
        _error = 'Biometric setup cancelled. Retry or skip for now.';
      });
    }
  }

  Future<void> _skipBiometric() async {
    if (_busy) return;
    setState(() => _busy = true);
    await widget.backend.setBiometricEnabled(false);
    if (!mounted) return;
    setState(() {
      _busy = false;
      _biometricEnabled = false;
      _error = null;
      _stage = _MpinGateStage.unlocked;
    });
  }

  Future<void> _submitPin() async {
    if (_busy) return;
    final pin = _pinController.text.trim();
    if (pin.length < 4) {
      setState(() => _error = 'Enter at least 4 digits');
      return;
    }
    setState(() => _busy = true);
    final ok = await widget.backend.verifyPin(pin);
    if (!mounted) return;
    if (ok) {
      _pinController.clear();
      setState(() {
        _busy = false;
        _stage = _MpinGateStage.unlocked;
        _error = null;
      });
    } else {
      setState(() {
        _busy = false;
        _error = 'Incorrect MPIN';
      });
    }
  }

  InputDecoration _pinDecoration(String hint) {
    return InputDecoration(
      filled: true,
      fillColor: const Color(0xFFF4F4F5),
      hintText: hint,
      hintStyle: const TextStyle(color: Color(0xFFA1A1AA)),
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: BorderSide.none,
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: Colors.black, width: 1.5),
      ),
      suffixIcon: TextButton(
        onPressed: () => setState(() => _obscure = !_obscure),
        child: Text(
          _obscure ? 'Show' : 'Hide',
          style: const TextStyle(
            color: Colors.black,
            fontSize: 12,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
    );
  }

  Widget _buildPinField({
    required TextEditingController controller,
    required String hint,
    required VoidCallback onSubmitted,
    Key? fieldKey,
  }) {
    return TextField(
      key: fieldKey,
      controller: controller,
      obscureText: _obscure,
      keyboardType: TextInputType.number,
      inputFormatters: [FilteringTextInputFormatter.digitsOnly],
      onSubmitted: (_) => onSubmitted(),
      style: const TextStyle(
        color: Colors.black,
        fontSize: 18,
        letterSpacing: 4,
        fontWeight: FontWeight.w600,
      ),
      decoration: _pinDecoration(hint),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (!_isEnabled || _stage == _MpinGateStage.unlocked) {
      return widget.child;
    }
    if (_stage == _MpinGateStage.loading) {
      return const Scaffold(
        backgroundColor: Colors.white,
        body: Center(
          child: CircularProgressIndicator(color: Colors.black),
        ),
      );
    }

    final isSetupPin = _stage == _MpinGateStage.setupPin;
    final isSetupBio = _stage == _MpinGateStage.setupBiometric;

    final title = isSetupPin
        ? 'Set Up MPIN'
        : isSetupBio
            ? 'Enable Biometric Unlock?'
            : 'Enter MPIN';
    final subtitle = isSetupPin
        ? 'Create a 4+ digit numeric MPIN to protect Remote-Dots.'
        : isSetupBio
            ? 'Use your fingerprint or face to unlock Remote-Dots faster, or skip to use your MPIN.'
            : 'Unlock Remote-Dots to access your devices.';

    return Scaffold(
      backgroundColor: const Color(0xFFF4F4F5),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Container(
              constraints: const BoxConstraints(maxWidth: 380),
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: const Color(0xFFE4E4E7)),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Align(
                    alignment: Alignment.centerLeft,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(
                        color: Colors.black,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: const Text(
                        'REMOTE-DOTS',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 1.2,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 18),
                  Text(
                    title,
                    style: const TextStyle(
                      color: Colors.black,
                      fontSize: 22,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    subtitle,
                    style: const TextStyle(
                      color: Color(0xFF71717A),
                      fontSize: 13,
                    ),
                  ),
                  const SizedBox(height: 20),
                  if (isSetupPin) ...[
                    _buildPinField(
                      fieldKey: const Key('mpin_setup_pin_field'),
                      controller: _pinController,
                      hint: 'New MPIN (4+ digits)',
                      onSubmitted: _submitSetupPin,
                    ),
                    const SizedBox(height: 12),
                    _buildPinField(
                      fieldKey: const Key('mpin_setup_confirm_field'),
                      controller: _confirmPinController,
                      hint: 'Confirm MPIN',
                      onSubmitted: _submitSetupPin,
                    ),
                  ] else if (!isSetupBio) ...[
                    _buildPinField(
                      fieldKey: const Key('mpin_unlock_pin_field'),
                      controller: _pinController,
                      hint: '••••',
                      onSubmitted: _submitPin,
                    ),
                  ],
                  if (_error != null) ...[
                    const SizedBox(height: 10),
                    Text(
                      _error!,
                      style: const TextStyle(
                        color: Color(0xFFDC2626),
                        fontSize: 12,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                  const SizedBox(height: 18),
                  if (isSetupPin)
                    ElevatedButton(
                      onPressed: _busy ? null : _submitSetupPin,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.black,
                        foregroundColor: Colors.white,
                        elevation: 0,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      child: const Text(
                        'Save MPIN',
                        style: TextStyle(
                            fontSize: 15, fontWeight: FontWeight.w600),
                      ),
                    )
                  else if (isSetupBio) ...[
                    ElevatedButton.icon(
                      onPressed: _busy ? null : _optInBiometric,
                      icon: const Icon(Icons.fingerprint, size: 20),
                      label: const Text(
                        'Enable Biometrics',
                        style: TextStyle(
                            fontSize: 15, fontWeight: FontWeight.w600),
                      ),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.black,
                        foregroundColor: Colors.white,
                        elevation: 0,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                    ),
                    const SizedBox(height: 10),
                    OutlinedButton(
                      onPressed: _busy ? null : _skipBiometric,
                      style: OutlinedButton.styleFrom(
                        backgroundColor: Colors.white,
                        side: const BorderSide(color: Color(0xFFE4E4E7)),
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      child: const Text(
                        'Skip for now',
                        style: TextStyle(
                            color: Colors.black, fontWeight: FontWeight.w600),
                      ),
                    ),
                  ] else ...[
                    ElevatedButton(
                      onPressed: _busy ? null : _submitPin,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.black,
                        foregroundColor: Colors.white,
                        elevation: 0,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      child: const Text(
                        'Unlock',
                        style: TextStyle(
                            fontSize: 15, fontWeight: FontWeight.w600),
                      ),
                    ),
                    if (_biometricEnabled && _biometricAvailable) ...[
                      const SizedBox(height: 10),
                      OutlinedButton.icon(
                        onPressed: _tryBiometric,
                        icon: const Icon(Icons.fingerprint,
                            color: Colors.black, size: 20),
                        label: const Text(
                          'Unlock with Biometrics',
                          style: TextStyle(
                              color: Colors.black, fontWeight: FontWeight.w600),
                        ),
                        style: OutlinedButton.styleFrom(
                          backgroundColor: Colors.white,
                          side: const BorderSide(color: Color(0xFFE4E4E7)),
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                      ),
                    ],
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
