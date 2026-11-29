package dev.jacquetech.cronella;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@ConfigurationPropertiesScan
@EnableScheduling
public class CronellaApplication {

    public static void main(String[] args) {
        SpringApplication.run(CronellaApplication.class, args);
    }
}
