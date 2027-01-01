package com.fraudguard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;
import org.springframework.stereotype.Controller;
import org.springframework.stereotype.Repository;
import org.springframework.stereotype.Service;

class ArchitectureTests {
  @Test
  void modulesExposeOnlyPublicApisAndHaveNoCycles() {
    ApplicationModules.of(FraudGuardApplication.class).verify();
  }

  @Test
  void enforceSchoolLayers() {
    var classes =
        new ClassFileImporter()
            .withImportOption(ImportOption.Predefined.DO_NOT_INCLUDE_TESTS)
            .importPackages("com.fraudguard");
    classes.forEach(ArchitectureTests::checkLayer);
  }

  @Test
  void rejectsConcreteServiceAndRepositoryShortcuts() {
    var fixtures =
        new ClassFileImporter()
            .importClasses(
                DirectRepository.class,
                DirectImplementation.class,
                MissingInterface.class,
                SampleRepository.class);
    for (var example :
        java.util.List.of(
            DirectRepository.class, DirectImplementation.class, MissingInterface.class)) {
      var type = fixtures.get(example);
      assertThatThrownBy(() -> checkLayer(type))
          .as(example.getSimpleName())
          .isInstanceOf(AssertionError.class)
          .hasMessageContaining(example.getSimpleName());
    }
  }

  @Repository
  interface SampleRepository {}

  @Service
  @org.springframework.boot.test.context.TestComponent
  static class MissingInterface {}

  @Controller
  @org.springframework.boot.test.context.TestComponent
  record DirectRepository(SampleRepository repository) {}

  @Controller
  @org.springframework.boot.test.context.TestComponent
  record DirectImplementation(MissingInterface service) {}

  private static void checkLayer(JavaClass type) {

    if (type.isAnnotatedWith(Service.class) || type.getPackageName().endsWith(".service.impl")) {
      assertThat(type.getRawInterfaces())
          .as("%s must implement a service interface", type)
          .anyMatch(
              api ->
                  api.getPackageName().endsWith(".service")
                      && api.getSimpleName().endsWith("Service"));
    }
    if (type.getPackageName().endsWith(".service") && type.getSimpleName().endsWith("Service")) {
      assertThat(type.isInterface()).as("%s must be an interface", type).isTrue();
    }
    for (var dependency : type.getDirectDependenciesFromSelf()) {
      var target = dependency.getTargetClass();
      if (!target.getName().startsWith("com.fraudguard.")) continue;
      if (controller(type)) {
        assertThat(
                repository(target)
                    || target.isAnnotatedWith(Service.class)
                    || (target.getPackageName().contains(".service.")
                            || target.getPackageName().endsWith(".service"))
                        && !target.isInterface())
            .as(dependency.getDescription())
            .isFalse();
      }
      if (repository(type)) {
        assertThat(controller(target) || target.getPackageName().contains(".service"))
            .as(dependency.getDescription())
            .isFalse();
      }
      if (repository(target)) {
        assertThat(module(type)).as(dependency.getDescription()).isEqualTo(module(target));
      }
    }
  }

  private static boolean controller(JavaClass type) {
    return type.isAnnotatedWith(Controller.class)
        || type.isMetaAnnotatedWith(Controller.class)
        || type.getPackageName().endsWith(".controller");
  }

  private static boolean repository(JavaClass type) {
    return type.getPackageName().endsWith(".repository")
        || type.isAnnotatedWith(Repository.class)
        || type.isAssignableTo(org.springframework.data.repository.Repository.class);
  }

  private static String module(JavaClass type) {
    return type.getPackageName().replaceFirst("^com\\.fraudguard\\.?", "").split("\\.")[0];
  }
}
