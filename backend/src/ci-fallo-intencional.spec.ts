describe('Demostracion de bloqueo del pipeline', () => {
  it('falla intencionalmente para impedir que el PR pase los checks', () => {
    throw new Error('Fallo intencional para comprobar el bloqueo del PR por CI');
  });
});
